import { cookies } from "next/headers";
import { eq, and, gt, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSupabaseAdmin } from "./supabase";
import { generateToken, hashToken, newId } from "./crypto";

export const SESSION_COOKIE_NAME = "staysetu_session";
const LEGACY_SESSION_COOKIE_NAME = "pgmitra_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days for standard users
const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours for admin accounts

export function getClientIp(req: Request): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "local";
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: "seeker" | "owner" | "admin";
  roles: string[];
  occupation: string | null;
  bio: string | null;
}

export async function createSession(
  userId: string,
  role?: string
): Promise<string> {
  const rawToken = generateToken(32);
  const tokenHash = hashToken(rawToken);
  const isAdmin = role === "admin" || role === "super_admin";
  const ttl = isAdmin ? ADMIN_SESSION_TTL_MS : SESSION_TTL_MS;
  const expiresAt = new Date(Date.now() + ttl);

  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from("sessions").insert({
      id: newId("sess"),
      user_id: userId,
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
    });
    if (error) throw error;
  } else {
    const db = await getDb();
    await db.insert(schema.sessions).values({
      id: newId("sess"),
      userId,
      tokenHash,
      expiresAt,
    });
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return rawToken;
}

export async function destroyOtherUserSessions(userId: string): Promise<void> {
  const cookieStore = await cookies();
  const rawToken =
    cookieStore.get(SESSION_COOKIE_NAME)?.value ||
    cookieStore.get(LEGACY_SESSION_COOKIE_NAME)?.value;

  const sb = getSupabaseAdmin();
  if (sb) {
    let query = sb.from("sessions").delete().eq("user_id", userId);
    if (rawToken) {
      query = query.neq("token_hash", hashToken(rawToken));
    }
    const { error } = await query;
    if (error) throw error;
    return;
  }

  const db = await getDb();
  if (rawToken) {
    await db
      .delete(schema.sessions)
      .where(
        and(
          eq(schema.sessions.userId, userId),
          ne(schema.sessions.tokenHash, hashToken(rawToken))
        )
      );
  } else {
    await db.delete(schema.sessions).where(eq(schema.sessions.userId, userId));
  }
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken =
    cookieStore.get(SESSION_COOKIE_NAME)?.value ||
    cookieStore.get(LEGACY_SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    const sb = getSupabaseAdmin();
    if (sb) {
      await sb.from("sessions").delete().eq("token_hash", tokenHash);
    } else {
      const db = await getDb();
      await db
        .delete(schema.sessions)
        .where(eq(schema.sessions.tokenHash, tokenHash));
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(LEGACY_SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken =
      cookieStore.get(SESSION_COOKIE_NAME)?.value ||
      cookieStore.get(LEGACY_SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const tokenHash = hashToken(rawToken);
    const nowIso = new Date().toISOString();
    const sb = getSupabaseAdmin();

    if (sb) {
      const { data: sessRows, error: sessErr } = await sb
        .from("sessions")
        .select("user_id")
        .eq("token_hash", tokenHash)
        .gt("expires_at", nowIso)
        .limit(1);
      if (sessErr || !sessRows || sessRows.length === 0) return null;

      const userId = String((sessRows[0] as { user_id: string }).user_id);
      const [userRes, rolesRes] = await Promise.all([
        sb
          .from("users")
          .select("id, email, name, phone, role, occupation, bio, is_active")
          .eq("id", userId)
          .limit(1),
        sb.from("user_roles").select("role").eq("user_id", userId),
      ]);

      const u = userRes.data?.[0] as
        | {
            id: string;
            email: string;
            name: string;
            phone: string | null;
            role: string;
            occupation: string | null;
            bio: string | null;
            is_active: boolean;
          }
        | undefined;
      if (!u || !u.is_active) return null;

      const extraRoles = (rolesRes.data || []).map((r) =>
        String((r as { role: string }).role)
      );
      const roles = Array.from(new Set([u.role, ...extraRoles]));

      return {
        id: u.id,
        email: u.email,
        name: u.name,
        phone: u.phone,
        role: u.role as SessionUser["role"],
        roles,
        occupation: u.occupation,
        bio: u.bio,
      };
    }

    const db = await getDb();
    const rows = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        name: schema.users.name,
        phone: schema.users.phone,
        role: schema.users.role,
        occupation: schema.users.occupation,
        bio: schema.users.bio,
        isActive: schema.users.isActive,
      })
      .from(schema.sessions)
      .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
      .where(
        and(
          eq(schema.sessions.tokenHash, tokenHash),
          gt(schema.sessions.expiresAt, new Date())
        )
      )
      .limit(1);

    if (rows.length === 0 || !rows[0].isActive) return null;
    const u = rows[0];
    const extraRoles = await db
      .select({ role: schema.userRoles.role })
      .from(schema.userRoles)
      .where(eq(schema.userRoles.userId, u.id));
    const roles = Array.from(
      new Set([u.role, ...extraRoles.map((r) => r.role)])
    );
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      phone: u.phone,
      role: u.role as SessionUser["role"],
      roles,
      occupation: u.occupation,
      bio: u.bio,
    };
  } catch {
    return null;
  }
}

// Simple in-memory sliding window rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxRequests = 20,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1 };
  }
  if (bucket.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }
  bucket.count += 1;
  return { allowed: true, remaining: maxRequests - bucket.count };
}
