import { sql } from "drizzle-orm";
import {
  bigint,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { question, questionRevision } from "./assessment";
import { user } from "./auth";
import { at, createdAt, primaryId } from "./columns";

export const reviewEntity = pgEnum("review_entity", [
  "question_revision",
  "vocabulary_sense",
  "kanji",
  "grammar_point",
  "example_sentence",
  "lesson",
  "ai_explanation",
]);

export const reviewDecision = pgEnum("review_decision", [
  "approved",
  "changes_requested",
  "rejected",
]);

/** Lịch sử duyệt nội dung. */
export const contentReview = pgTable(
  "content_review",
  {
    id: primaryId(),
    entityType: reviewEntity("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    reviewerId: text("reviewer_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    decision: reviewDecision("decision").notNull(),
    comment: text("comment"),
    createdAt: createdAt(),
  },
  (t) => [index("content_review_entity_idx").on(t.entityType, t.entityId)],
);

/** Ai đã đổi gì, ghi thêm chứ không sửa. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    changes: jsonb("changes").$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [index("audit_log_entity_idx").on(t.entityType, t.entityId)],
);

export const reportReason = pgEnum("report_reason", [
  "wrong_answer",
  "typo",
  "bad_explanation",
  "media_problem",
  "other",
]);

export const reportStatus = pgEnum("report_status", [
  "open",
  "resolved",
  "dismissed",
]);

/** Người học báo lỗi câu hỏi. */
export const contentReport = pgTable(
  "content_report",
  {
    id: primaryId(),
    reporterId: text("reporter_id").references(() => user.id, {
      onDelete: "set null",
    }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => question.id, { onDelete: "cascade" }),
    revisionId: uuid("revision_id")
      .notNull()
      .references(() => questionRevision.id, { onDelete: "restrict" }),
    reason: reportReason("reason").notNull(),
    message: text("message"),
    status: reportStatus("status").notNull().default("open"),
    resolvedBy: text("resolved_by").references(() => user.id, {
      onDelete: "set null",
    }),
    resolvedAt: at("resolved_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("content_report_queue_idx").on(t.status, t.createdAt),
    uniqueIndex("content_report_one_open_idx")
      .on(t.reporterId, t.revisionId, t.reason)
      .where(sql`${t.status} = 'open'`),
  ],
);
