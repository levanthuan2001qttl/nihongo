import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { at, createdAt, primaryId, updatedAt } from "./columns";

/**
 * Sổ đăng ký nguồn dữ liệu. Mọi bản ghi nội dung đều trỏ về một nguồn,
 * để ghi công đúng giấy phép và gỡ được toàn bộ dữ liệu của một nguồn khi cần.
 */
export const contentSource = pgTable("content_source", {
  id: primaryId(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  homepageUrl: text("homepage_url"),
  license: text("license").notNull(),
  licenseUrl: text("license_url"),
  /** Dòng ghi công phải hiển thị cho người dùng. */
  attribution: text("attribution").notNull(),
  /** Đã đọc giấy phép ở trang gốc hay chưa. */
  licenseVerified: boolean("license_verified").notNull().default(false),
  /** Chu kỳ cập nhật bắt buộc hoặc khuyến nghị, tính theo ngày. */
  refreshEveryDays: integer("refresh_every_days"),
  notes: text("notes"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Khóa ngoại tới nguồn dữ liệu. Không cho xóa nguồn khi còn dữ liệu. */
export const sourceRef = (name = "source_id") =>
  uuid(name).references(() => contentSource.id, { onDelete: "restrict" });

export const mediaKind = pgEnum("media_kind", ["audio", "image", "stroke_svg"]);

/** Tệp nằm trong kho file, cơ sở dữ liệu chỉ giữ khóa và thông tin mô tả. */
export const mediaAsset = pgTable("media_asset", {
  id: primaryId(),
  kind: mediaKind("kind").notNull(),
  storageKey: text("storage_key").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  byteSize: integer("byte_size").notNull(),
  durationMs: integer("duration_ms"),
  /** Mã băm nội dung, chống tải trùng. */
  sha256: text("sha256").notNull().unique(),
  sourceId: sourceRef().notNull(),
  /** Ghi công riêng cho tệp, ví dụ người thu âm. */
  credit: text("credit"),
  createdBy: text("created_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: createdAt(),
});

export const importStatus = pgEnum("import_status", [
  "running",
  "succeeded",
  "failed",
]);

/** Mỗi lần nhập dữ liệu từ nguồn ngoài. */
export const importRun = pgTable(
  "import_run",
  {
    id: primaryId(),
    sourceId: sourceRef().notNull(),
    status: importStatus("status").notNull().default("running"),
    sourceVersion: text("source_version"),
    stats: jsonb("stats").$type<Record<string, number>>(),
    error: text("error"),
    startedAt: at("started_at").notNull().defaultNow(),
    finishedAt: at("finished_at"),
  },
  (t) => [
    index("import_run_source_idx").on(t.sourceId, t.startedAt),
    // Mỗi nguồn chỉ có một lần nhập đang chạy.
    uniqueIndex("import_run_one_running_idx")
      .on(t.sourceId)
      .where(sql`${t.status} = 'running'`),
  ],
);
