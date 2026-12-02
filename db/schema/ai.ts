import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { Explanation } from "@/modules/assessment/types";
import { questionRevision } from "./assessment";
import { user } from "./auth";
import { createdAt, primaryId, updatedAt } from "./columns";
import { reviewStatus } from "./enums";

export const aiFeature = pgEnum("ai_feature", [
  "explanation",
  "chat",
  "content_draft",
]);

/** Lời giải do AI viết trước, chỉ hiện cho người học sau khi được duyệt. */
export const aiExplanation = pgTable(
  "ai_explanation",
  {
    id: primaryId(),
    revisionId: uuid("revision_id")
      .notNull()
      .references(() => questionRevision.id, { onDelete: "restrict" }),
    locale: text("locale").notNull().default("vi"),
    model: text("model").notNull(),
    promptVersion: text("prompt_version").notNull(),
    content: jsonb("content").$type<Explanation>().notNull(),
    status: reviewStatus("status").notNull().default("unreviewed"),
    batchId: text("batch_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("ai_explanation_unq").on(
      t.revisionId,
      t.locale,
      t.promptVersion,
      t.model,
    ),
    index("ai_explanation_queue_idx").on(t.status, t.createdAt),
  ],
);

export const aiConversation = pgTable(
  "ai_conversation",
  {
    id: primaryId(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Câu hỏi đang được thảo luận, nếu có. */
    revisionId: uuid("revision_id").references(() => questionRevision.id, {
      onDelete: "restrict",
    }),
    title: text("title"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("ai_conversation_user_idx").on(t.userId, t.updatedAt)],
);

export const aiRole = pgEnum("ai_role", ["user", "assistant"]);

export const aiMessage = pgTable(
  "ai_message",
  {
    id: primaryId(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => aiConversation.id, { onDelete: "cascade" }),
    role: aiRole("role").notNull(),
    /** Các khối nội dung đúng như API trả về, để gửi lại không đổi. */
    content: jsonb("content").$type<unknown[]>().notNull(),
    model: text("model"),
    stopReason: text("stop_reason"),
    createdAt: createdAt(),
  },
  (t) => [index("ai_message_conversation_idx").on(t.conversationId, t.createdAt)],
);

/** Mỗi lần gọi mô hình, để theo dõi chi phí. */
export const aiUsage = pgTable(
  "ai_usage",
  {
    id: primaryId(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    feature: aiFeature("feature").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    cacheReadTokens: integer("cache_read_tokens").notNull().default(0),
    cacheWriteTokens: integer("cache_write_tokens").notNull().default(0),
    /** Một phần triệu đô la, tính theo bảng giá lúc gọi. */
    costMicroUsd: bigint("cost_micro_usd", { mode: "number" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("ai_usage_time_idx").on(t.createdAt),
    index("ai_usage_user_idx").on(t.userId, t.createdAt),
  ],
);

/** Bộ đếm lượt dùng trong ngày, tăng bằng một câu lệnh để không bị vượt trần. */
export const aiDailyQuota = pgTable(
  "ai_daily_quota",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    feature: aiFeature("feature").notNull(),
    used: integer("used").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.day, t.feature] }),
    check("ai_daily_quota_used_chk", sql`${t.used} >= 0`),
  ],
);
