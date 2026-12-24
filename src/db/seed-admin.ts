import { eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { generateToken, hashPassword, newId } from "../lib/crypto";

export interface AdminSeedOptions {
  email?: string;
  password?: string;
  name?: string;
  rotateExisting?: boolean;
}

export interface AdminSeedResult {
  action: "created" | "rotated" | "unchanged";
  adminId: string;
  email: string;
  sessionsRevoked: number;
  lockedRandomPassword: boolean;
}

export function validateAdminPasswordPolicy(password: string): {
  ok: boolean;
  error?: string;
} {
  if (password.length < 16) {
    return {
      ok: false,
      error: "Admin password must be at least 16 characters long.",
    };
  }
  if (!/[A-Z]/.test(password)) {
    return {
      ok: false,
      error: "Admin password must contain at least one uppercase letter.",
    };
  }
  if (!/[a-z]/.test(password)) {
    return {
      ok: false,
      error: "Admin password must contain at least one lowercase letter.",
    };
  }
  if (!/\d/.test(password)) {
    return {
      ok: false,
      error: "Admin password must contain at least one digit.",
    };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return {
      ok: false,
      error: "Admin password must contain at least one special character.",
    };
  }
  if (/^(password|admin|staysetu|123456|qwerty)/i.test(password)) {
    return {
      ok: false,
      error: "Admin password must not use predictable dictionary prefixes.",
    };
  }
  return { ok: true };
}

export async function seedSecureAdminCredentials(
  db: PostgresJsDatabase<typeof schema>,
  options: AdminSeedOptions = {}
): Promise<AdminSeedResult> {
  const email = (
    options.email ||
    process.env.SEED_ADMIN_EMAIL ||
    "admin@staysetu.in"
  )
    .trim()
    .toLowerCase();

  const rawPassword = (options.password ?? process.env.SEED_ADMIN_PASSWORD ?? "").trim();
  const rotateExisting =
    options.rotateExisting ?? process.env.ROTATE_ADMIN_PASSWORD === "true";

  if (rawPassword) {
    const policy = validateAdminPasswordPolicy(rawPassword);
    if (!policy.ok) {
      throw new Error(policy.error);
    }
  }

  const [existing] = await db
    .select({ id: schema.users.id, email: schema.users.email })
    .from(schema.users)
    .where(eq(schema.users.id, "usr_admin"))
    .limit(1);

  if (!existing) {
    const lockedRandomPassword = !rawPassword;
    const passwordHash = hashPassword(rawPassword || generateToken(32));

    await db.transaction(async (tx) => {
      await tx
        .insert(schema.users)
        .values({
          id: "usr_admin",
          email,
          passwordHash,
          name: options.name || "StaySetu Super Admin",
          role: "admin",
          occupation: "Platform Administrator",
          isActive: true,
          verificationStatus: "verified",
          dpdpConsentAt: new Date(),
        })
        .onConflictDoNothing();

      await tx
        .insert(schema.userRoles)
        .values([
          {
            userId: "usr_admin",
            role: "admin",
            assignedBy: "usr_admin",
          },
          {
            userId: "usr_admin",
            role: "super_admin",
            assignedBy: "usr_admin",
          },
        ])
        .onConflictDoNothing();

      await tx.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: "usr_admin",
        actorRole: "super_admin",
        action: "admin.credentials.seeded",
        entityType: "user",
        entityId: "usr_admin",
        details: JSON.stringify({
          email,
          lockedRandomPassword,
        }),
      });
    });

    return {
      action: "created",
      adminId: "usr_admin",
      email,
      sessionsRevoked: 0,
      lockedRandomPassword,
    };
  }

  if (rawPassword && rotateExisting) {
    const passwordHash = hashPassword(rawPassword);
    let sessionsRevoked = 0;

    await db.transaction(async (tx) => {
      await tx
        .update(schema.users)
        .set({
          email,
          passwordHash,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(schema.users.id, "usr_admin"));

      const deletedSessions = await tx
        .delete(schema.sessions)
        .where(eq(schema.sessions.userId, "usr_admin"))
        .returning({ id: schema.sessions.id });
      sessionsRevoked = deletedSessions.length;

      await tx
        .insert(schema.userRoles)
        .values([
          {
            userId: "usr_admin",
            role: "admin",
            assignedBy: "usr_admin",
          },
          {
            userId: "usr_admin",
            role: "super_admin",
            assignedBy: "usr_admin",
          },
        ])
        .onConflictDoNothing();

      await tx.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: "usr_admin",
        actorRole: "super_admin",
        action: "admin.credentials.rotated",
        entityType: "user",
        entityId: "usr_admin",
        details: JSON.stringify({
          email,
          sessionsRevoked,
        }),
      });
    });

    return {
      action: "rotated",
      adminId: "usr_admin",
      email,
      sessionsRevoked,
      lockedRandomPassword: false,
    };
  }

  return {
    action: "unchanged",
    adminId: "usr_admin",
    email: existing.email,
    sessionsRevoked: 0,
    lockedRandomPassword: false,
  };
}

// Standalone CLI execution (`npm run db:seed:admin`)
const isCli =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("seed-admin.ts");

if (isCli) {
  import("./index").then(async ({ getDb }) => {
    const db = await getDb();
    const res = await seedSecureAdminCredentials(db);
    console.log(
      `[seed-admin] action=${res.action} adminId=${res.adminId} email=${res.email} sessionsRevoked=${res.sessionsRevoked} lockedRandom=${res.lockedRandomPassword}`
    );
    process.exit(0);
  });
}
