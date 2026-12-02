import { migrate } from "drizzle-orm/node-postgres/migrator";
import { databaseEnv } from "@/shared/config/env";
import { createDb } from "./client";
import { MIGRATIONS_FOLDER } from "./migrations-folder";

async function main() {
  const db = createDb(databaseEnv().DATABASE_URL);
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  await db.$client.end();
  console.log("Đã cập nhật lược đồ cơ sở dữ liệu.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
