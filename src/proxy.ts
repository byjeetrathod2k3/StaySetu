import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

let cachedRedirects: { expiresAt: number; map: Map<string, { target: string; code: number }> } | null =
  null;

async function getActiveRedirects(): Promise<Map<string, { target: string; code: number }>> {
  if (cachedRedirects && cachedRedirects.expiresAt > Date.now()) {
    return cachedRedirects.map;
  }
  const db = await getDb();
  const rows = await db
    .select({
      sourcePath: schema.seoRedirects.sourcePath,
      targetPath: schema.seoRedirects.targetPath,
      statusCode: schema.seoRedirects.statusCode,
    })
    .from(schema.seoRedirects)
    .where(eq(schema.seoRedirects.isActive, true));

  const map = new Map<string, { target: string; code: number }>();
  for (const r of rows) {
    map.set(r.sourcePath, { target: r.targetPath, code: r.statusCode || 301 });
  }
  cachedRedirects = { expiresAt: Date.now() + 60_000, map };
  return map;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip internal assets and API routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/brand") ||
    pathname.startsWith("/images") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  try {
    const redirects = await getActiveRedirects();
    const match = redirects.get(pathname);
    if (match) {
      const targetUrl = match.target.startsWith("http")
        ? match.target
        : new URL(match.target, request.url);
      return NextResponse.redirect(targetUrl, match.code === 302 ? 302 : 301);
    }
  } catch {
    // Never block page rendering if redirect lookup fails
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
