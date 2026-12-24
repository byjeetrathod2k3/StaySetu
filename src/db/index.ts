import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type DbInstance = ReturnType<typeof drizzlePg<typeof schema>>;

const globalForDb = globalThis as unknown as {
  __pgmitraDb?: DbInstance;
  __pgmitraPglite?: unknown;
  __pgmitraInitPromise?: Promise<DbInstance>;
};

async function initDatabase(): Promise<DbInstance> {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    const isLocalDb =
      databaseUrl.includes("localhost") ||
      databaseUrl.includes("127.0.0.1") ||
      databaseUrl.includes("sslmode=disable");

    // prepare: false ensures compatibility with Supabase Transaction Pooler (port 6543).
    // Keep max: 1 & short idle_timeout on Vercel serverless so concurrent lambdas don't exhaust Supabase Session Mode (pool_size: 15).
    const client = postgres(databaseUrl, {
      max: process.env.VERCEL ? 1 : 5,
      idle_timeout: process.env.VERCEL ? 5 : 20,
      connect_timeout: 10,
      prepare: false,
      ...(isLocalDb ? {} : { ssl: "require" }),
      connection: {
        statement_timeout: 15000,
      },
    });
    const db = drizzlePg(client, { schema });
    globalForDb.__pgmitraDb = db;
    return db;
  }

  if (process.env.VERCEL) {
    throw new Error(
      "DATABASE_URL is not configured. Set DATABASE_URL in Vercel Project Settings -> Environment Variables (use the Supabase Transaction Pooler URL on port 6543)."
    );
  }

  // Local / CI embedded real PostgreSQL via PGlite (dynamically imported so
  // production serverless/Worker bundles don't load local PGlite WASM/fs).
  const [{ default: fs }, { default: path }, { PGlite }, { drizzle: drizzlePglite }] =
    await Promise.all([
      import("node:fs"),
      import("node:path"),
      import("@electric-sql/pglite"),
      import("drizzle-orm/pglite"),
    ]);

  const dataDir =
    process.env.PGLITE_DATA_DIR || path.join(process.cwd(), ".data", "pglite");
  if (dataDir !== ":memory:") {
    fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  }

  const pglite =
    dataDir === ":memory:" ? new PGlite() : new PGlite(dataDir);
  await pglite.waitReady;
  globalForDb.__pgmitraPglite = pglite;

  const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
  if (fs.existsSync(migrationsDir)) {
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();
    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      await pglite.exec(sql);
    }
  }

  const db = drizzlePglite(pglite, { schema }) as unknown as DbInstance;
  globalForDb.__pgmitraDb = db;

  // Auto-seed local dev database if cities table is empty
  const existingCities = await db.select().from(schema.cities).limit(1);
  if (existingCities.length === 0) {
    const { seedDatabase } = await import("./seed-data");
    await seedDatabase(db);
  }

  return db;
}

export async function getDb(): Promise<DbInstance> {
  if (globalForDb.__pgmitraDb) return globalForDb.__pgmitraDb;
  if (!globalForDb.__pgmitraInitPromise) {
    globalForDb.__pgmitraInitPromise = initDatabase().catch((err) => {
      globalForDb.__pgmitraInitPromise = undefined;
      throw err;
    });
  }
  return globalForDb.__pgmitraInitPromise;
}

export { schema };
