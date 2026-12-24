import fs from "fs";
import path from "path";

function loadEnvFiles() {
  for (const filename of [".env", ".env.local"]) {
    const filePath = path.join(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      if (process.env[key] !== undefined) continue;
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvFiles();

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    console.log(
      "[seed-on-build] No DATABASE_URL configured; skipping build-time seed."
    );
    process.exit(0);
  }

  console.log("[seed-on-build] Connected DATABASE_URL detected. Auto-seeding...");
  const { getDb } = await import("./index");
  const { seedDatabase } = await import("./seed-data");
  const db = await getDb();
  await seedDatabase(db);
  console.log("[seed-on-build] Build-time database seed completed.");
  process.exit(0);
}

main().catch((err) => {
  console.error("[seed-on-build] Build-time seed failed:", err);
  process.exit(1);
});
