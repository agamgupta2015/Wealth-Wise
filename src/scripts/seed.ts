import { ensureDemoUserExists, DEMO_USER_EMAIL, DEMO_USER_PASSWORD } from "../lib/seed-data";
import { db } from "../lib/db";

async function main() {
  console.log("Seeding WealthWise database & RAG knowledge base...");
  const mode = await db.getMode();
  console.log(`Persistence mode: ${mode}`);
  const user = await ensureDemoUserExists();
  console.log(`Demo user ready: ${user.name} (${DEMO_USER_EMAIL} / ${DEMO_USER_PASSWORD})`);
  console.log("Seeding complete!");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
