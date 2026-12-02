import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseEnv } from "@/shared/config/env";
import * as schema from "./schema";

export function createDb(connectionString: string) {
  const pool = new Pool({ connectionString, max: 10 });
  return drizzle({ client: pool, schema });
}

export type Db = ReturnType<typeof createDb>;

// Giữ một nhóm kết nối duy nhất, kể cả khi `next dev` nạp lại mô-đun.
const globalStore = globalThis as unknown as { jlptDb?: Db };

export function getDb(): Db {
  globalStore.jlptDb ??= createDb(databaseEnv().DATABASE_URL);
  return globalStore.jlptDb;
}
