import { sql } from "drizzle-orm";
import { timestamp, uuid } from "drizzle-orm/pg-core";

/** Khóa chính UUIDv7 (PostgreSQL 18), tăng theo thời gian nên chỉ mục gọn. */
export const primaryId = () =>
  uuid("id").primaryKey().default(sql`uuidv7()`);

export const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const at = (name: string) => timestamp(name, { withTimezone: true });
