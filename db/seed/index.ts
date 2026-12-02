import { databaseEnv } from "@/shared/config/env";
import { createDb } from "../client";
import n5Try from "./data/n5-try.json";
import sources from "./data/sources.json";
import { seedExam, seedSources } from "./seed";

async function main() {
  const db = createDb(databaseEnv().DATABASE_URL);
  await seedSources(db, sources);
  await seedExam(db, n5Try);
  await db.$client.end();
  console.log("Đã nạp nguồn dữ liệu và bài làm thử N5.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
