import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { Explanation } from "@/modules/assessment/types";
import { user } from "./auth";
import { at, createdAt, primaryId, updatedAt } from "./columns";
import { grammarPoint, kanji, vocabulary } from "./dictionary";
import { jlptLevel, jlptSection, publishStatus, questionType } from "./enums";
import { mediaAsset, sourceRef } from "./sources";

const mediaRef = (name: string) =>
  uuid(name).references(() => mediaAsset.id, { onDelete: "restrict" });

export const passageKind = pgEnum("passage_kind", [
  "reading",
  "listening_script",
]);

/** Bài đọc hoặc lời thoại dùng chung cho nhiều câu hỏi. */
export const passage = pgTable("passage", {
  id: primaryId(),
  externalKey: text("external_key").notNull().unique(),
  level: jlptLevel("level").notNull(),
  kind: passageKind("kind").notNull(),
  body: text("body").notNull(),
  translationVi: text("translation_vi"),
  audioAssetId: mediaRef("audio_asset_id"),
  imageAssetId: mediaRef("image_asset_id"),
  sourceId: sourceRef().notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Danh tính ổn định của câu hỏi. Nội dung nằm ở question_revision. */
export const question = pgTable(
  "question",
  {
    id: primaryId(),
    /** Mã do người soạn đặt, dùng khi nhập lại nội dung. */
    externalKey: text("external_key").notNull().unique(),
    level: jlptLevel("level").notNull(),
    section: jlptSection("section").notNull(),
    type: questionType("type").notNull(),
    status: publishStatus("status").notNull().default("draft"),
    publishedRevisionId: uuid("published_revision_id"),
    sourceId: sourceRef().notNull(),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("question_bank_idx").on(t.level, t.type, t.status),
    check(
      "question_published_has_revision_chk",
      sql`${t.status} <> 'published' or ${t.publishedRevisionId} is not null`,
    ),
    // Phiên bản được xuất bản phải thuộc đúng câu hỏi này.
    foreignKey({
      name: "question_published_revision_fk",
      columns: [t.publishedRevisionId, t.id],
      foreignColumns: [
        questionRevision.id as AnyPgColumn,
        questionRevision.questionId as AnyPgColumn,
      ],
    }),
  ],
);

/**
 * Một phiên bản nội dung. Không sửa, không xóa (có trigger chặn): sửa câu hỏi là
 * thêm phiên bản mới, nên kết quả thi cũ luôn trỏ đúng nội dung đã làm.
 */
export const questionRevision = pgTable(
  "question_revision",
  {
    id: primaryId(),
    questionId: uuid("question_id")
      .notNull()
      .references((): AnyPgColumn => question.id, { onDelete: "restrict" }),
    version: integer("version").notNull(),
    instructionJa: text("instruction_ja").notNull(),
    instructionVi: text("instruction_vi").notNull(),
    stem: text("stem").notNull(),
    choices: jsonb("choices").$type<string[]>().notNull(),
    answerIndex: smallint("answer_index").notNull(),
    explanation: jsonb("explanation").$type<Explanation>().notNull(),
    /** Dữ liệu riêng của dạng câu, ví dụ thứ tự đúng của câu sắp xếp ★. */
    extra: jsonb("extra").$type<Record<string, unknown>>(),
    passageId: uuid("passage_id").references(() => passage.id, {
      onDelete: "restrict",
    }),
    audioAssetId: mediaRef("audio_asset_id"),
    imageAssetId: mediaRef("image_asset_id"),
    /** Băm của nội dung, để nhập lại không tạo phiên bản trùng. */
    contentHash: text("content_hash").notNull(),
    createdBy: text("created_by"),
    createdAt: createdAt(),
  },
  (t) => [
    unique("question_revision_version_unq").on(t.questionId, t.version),
    unique("question_revision_owner_unq").on(t.id, t.questionId),
    check(
      "question_revision_choices_chk",
      sql`case when jsonb_typeof(${t.choices}) = 'array'
          then jsonb_array_length(${t.choices}) between 3 and 4
            and ${t.answerIndex} >= 0
            and ${t.answerIndex} < jsonb_array_length(${t.choices})
          else false end`,
    ),
  ],
);

/** Kiến thức mà câu hỏi kiểm tra, để chỉ ra điểm yếu của người học. */
export const questionTarget = pgTable(
  "question_target",
  {
    id: primaryId(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => question.id, { onDelete: "cascade" }),
    vocabularyId: uuid("vocabulary_id").references(() => vocabulary.id, {
      onDelete: "cascade",
    }),
    kanjiLiteral: text("kanji_literal").references(() => kanji.literal, {
      onDelete: "cascade",
    }),
    grammarPointId: uuid("grammar_point_id").references(() => grammarPoint.id, {
      onDelete: "cascade",
    }),
  },
  (t) => [
    index("question_target_question_idx").on(t.questionId),
    check(
      "question_target_one_chk",
      sql`num_nonnulls(${t.vocabularyId}, ${t.kanjiLiteral}, ${t.grammarPointId}) = 1`,
    ),
  ],
);

export const examKind = pgEnum("exam_kind", [
  "trial",
  "diagnostic",
  "mini",
  "full",
]);

export const exam = pgTable(
  "exam",
  {
    id: primaryId(),
    slug: text("slug").notNull().unique(),
    level: jlptLevel("level").notNull(),
    kind: examKind("kind").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    sourceId: sourceRef().notNull(),
    status: publishStatus("status").notNull().default("draft"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("exam_listing_idx").on(t.level, t.kind, t.status)],
);

export const examSection = pgTable(
  "exam_section",
  {
    id: primaryId(),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exam.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    title: text("title").notNull(),
    /** null là không tính giờ. */
    durationSeconds: integer("duration_seconds"),
  },
  (t) => [
    unique("exam_section_position_unq").on(t.examId, t.position),
    check(
      "exam_section_duration_chk",
      sql`${t.durationSeconds} is null or ${t.durationSeconds} > 0`,
    ),
  ],
);

/** Đề ghim đúng phiên bản câu hỏi, sửa câu hỏi không làm đề cũ đổi ngầm. */
export const examItem = pgTable(
  "exam_item",
  {
    sectionId: uuid("section_id")
      .notNull()
      .references(() => examSection.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    revisionId: uuid("revision_id")
      .notNull()
      .references(() => questionRevision.id, { onDelete: "restrict" }),
  },
  (t) => [
    primaryKey({ columns: [t.sectionId, t.position] }),
    unique("exam_item_revision_unq").on(t.sectionId, t.revisionId),
  ],
);

export const attemptMode = pgEnum("attempt_mode", ["learn", "speed", "exam"]);
export const attemptStatus = pgEnum("attempt_status", [
  "in_progress",
  "submitted",
  "expired",
  "abandoned",
]);

export interface AttemptResult {
  correct: number;
  total: number;
  /** Điểm ước tính theo nhóm, chỉ có với đề đủ phần. */
  estimatedScores?: Record<string, number>;
}

export const attempt = pgTable(
  "attempt",
  {
    id: primaryId(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** null khi luyện theo dạng câu, không thuộc đề nào. */
    examId: uuid("exam_id").references(() => exam.id, { onDelete: "restrict" }),
    level: jlptLevel("level").notNull(),
    mode: attemptMode("mode").notNull(),
    status: attemptStatus("status").notNull().default("in_progress"),
    result: jsonb("result").$type<AttemptResult>(),
    startedAt: at("started_at").notNull().defaultNow(),
    submittedAt: at("submitted_at"),
  },
  (t) => [
    index("attempt_user_idx").on(t.userId, t.startedAt),
    uniqueIndex("attempt_one_open_per_exam_idx")
      .on(t.userId, t.examId)
      .where(sql`${t.status} = 'in_progress' and ${t.examId} is not null`),
  ],
);

/** Giờ của từng phần thi do máy chủ giữ, không tin đồng hồ trình duyệt. */
export const attemptSection = pgTable(
  "attempt_section",
  {
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempt.id, { onDelete: "cascade" }),
    sectionId: uuid("section_id")
      .notNull()
      .references(() => examSection.id, { onDelete: "restrict" }),
    startedAt: at("started_at").notNull().defaultNow(),
    deadlineAt: at("deadline_at"),
    submittedAt: at("submitted_at"),
  },
  (t) => [primaryKey({ columns: [t.attemptId, t.sectionId] })],
);

export const attemptAnswer = pgTable(
  "attempt_answer",
  {
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempt.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    revisionId: uuid("revision_id")
      .notNull()
      .references(() => questionRevision.id, { onDelete: "restrict" }),
    /** null là bỏ trống. */
    choiceIndex: smallint("choice_index"),
    isCorrect: boolean("is_correct"),
    flagged: boolean("flagged").notNull().default(false),
    timeMs: integer("time_ms"),
    answeredAt: at("answered_at"),
  },
  (t) => [
    primaryKey({ columns: [t.attemptId, t.position] }),
    unique("attempt_answer_revision_unq").on(t.attemptId, t.revisionId),
    index("attempt_answer_revision_idx").on(t.revisionId),
    check(
      "attempt_answer_choice_chk",
      sql`${t.choiceIndex} is null or ${t.choiceIndex} between 0 and 3`,
    ),
  ],
);
