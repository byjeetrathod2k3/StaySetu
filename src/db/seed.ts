import { getDb } from "./index";
import { seedDatabase } from "./seed-data";

async function main() {
  console.log("Seeding PGMitra PostgreSQL database...");
  const db = await getDb();
  await seedDatabase(db);
  console.log("Seed completed successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
