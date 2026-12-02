import { sql } from "drizzle-orm";
import {
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { question } from "./assessment";
import { user } from "./auth";
import { at, createdAt, primaryId, updatedAt } from "./columns";
import { grammarPoint, kanji, lesson, vocabulary } from "./dictionary";
import { jlptLevel } from "./enums";

const userRef = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const learnerProfile = pgTable(
  "learner_profile",
  {
    userId: userRef().primaryKey(),
    targetLevel: jlptLevel("target_level").notNull().default("N5"),
    examDate: date("exam_date"),
    dailyMinutes: smallint("daily_minutes").notNull().default(20),
    /** Cần để tính "ngày học" đúng múi giờ người học. */
    timezone: text("timezone").notNull().default("Asia/Ho_Chi_Minh"),
    settings: jsonb("settings").$type<{ furigana?: boolean }>().notNull().default({}),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("learner_daily_minutes_chk", sql`${t.dailyMinutes} between 5 and 600`),
  ],
);

/**
 * Thẻ ôn tập theo thuật toán FSRS. Tên cột bám theo kiểu Card của ts-fsrs.
 * Đúng một trong ba cột đối tượng được điền.
 */
export const srsCard = pgTable(
  "srs_card",
  {
    id: primaryId(),
    userId: userRef(),
    vocabularyId: uuid("vocabulary_id").references(() => vocabulary.id, {
      onDelete: "cascade",
    }),
    kanjiLiteral: text("kanji_literal").references(() => kanji.literal, {
      onDelete: "cascade",
    }),
    grammarPointId: uuid("grammar_point_id").references(() => grammarPoint.id, {
      onDelete: "cascade",
    }),
    due: at("due").notNull().defaultNow(),
    stability: doublePrecision("stability").notNull().default(0),
    difficulty: doublePrecision("difficulty").notNull().default(0),
    scheduledDays: integer("scheduled_days").notNull().default(0),
    learningSteps: smallint("learning_steps").notNull().default(0),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    /** 0 mới, 1 đang học, 2 ôn, 3 học lại. */
    state: smallint("state").notNull().default(0),
    lastReview: at("last_review"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("srs_card_due_idx").on(t.userId, t.due),
    uniqueIndex("srs_card_vocabulary_idx")
      .on(t.userId, t.vocabularyId)
      .where(sql`${t.vocabularyId} is not null`),
    uniqueIndex("srs_card_kanji_idx")
      .on(t.userId, t.kanjiLiteral)
      .where(sql`${t.kanjiLiteral} is not null`),
    uniqueIndex("srs_card_grammar_idx")
      .on(t.userId, t.grammarPointId)
      .where(sql`${t.grammarPointId} is not null`),
    check(
      "srs_card_one_item_chk",
      sql`num_nonnulls(${t.vocabularyId}, ${t.kanjiLiteral}, ${t.grammarPointId}) = 1`,
    ),
    check("srs_card_state_chk", sql`${t.state} between 0 and 3`),
  ],
);

/** Nhật ký ôn, không sửa. Dùng để tối ưu tham số FSRS sau này. */
export const srsReview = pgTable(
  "srs_review",
  {
    /** Trình duyệt tạo mã, gửi lại khi mất mạng không bị ghi hai lần. */
    id: uuid("id").primaryKey(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => srsCard.id, { onDelete: "cascade" }),
    rating: smallint("rating").notNull(),
    state: smallint("state").notNull(),
    due: at("due").notNull(),
    stability: doublePrecision("stability").notNull(),
    difficulty: doublePrecision("difficulty").notNull(),
    scheduledDays: integer("scheduled_days").notNull(),
    learningSteps: smallint("learning_steps").notNull(),
    reviewedAt: at("reviewed_at").notNull(),
  },
  (t) => [
    index("srs_review_card_idx").on(t.cardId, t.reviewedAt),
    check("srs_review_rating_chk", sql`${t.rating} between 1 and 4`),
  ],
);

/** Sổ câu sai. */
export const mistake = pgTable(
  "mistake",
  {
    userId: userRef(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => question.id, { onDelete: "cascade" }),
    wrongCount: integer("wrong_count").notNull().default(1),
    lastWrongAt: at("last_wrong_at").notNull().defaultNow(),
    resolvedAt: at("resolved_at"),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.questionId] }),
    index("mistake_open_idx").on(t.userId, t.resolvedAt),
  ],
);

export const bookmark = pgTable(
  "bookmark",
  {
    id: primaryId(),
    userId: userRef(),
    questionId: uuid("question_id").references(() => question.id, {
      onDelete: "cascade",
    }),
    vocabularyId: uuid("vocabulary_id").references(() => vocabulary.id, {
      onDelete: "cascade",
    }),
    kanjiLiteral: text("kanji_literal").references(() => kanji.literal, {
      onDelete: "cascade",
    }),
    grammarPointId: uuid("grammar_point_id").references(() => grammarPoint.id, {
      onDelete: "cascade",
    }),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [
    index("bookmark_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("bookmark_question_idx")
      .on(t.userId, t.questionId)
      .where(sql`${t.questionId} is not null`),
    uniqueIndex("bookmark_vocabulary_idx")
      .on(t.userId, t.vocabularyId)
      .where(sql`${t.vocabularyId} is not null`),
    uniqueIndex("bookmark_kanji_idx")
      .on(t.userId, t.kanjiLiteral)
      .where(sql`${t.kanjiLiteral} is not null`),
    uniqueIndex("bookmark_grammar_idx")
      .on(t.userId, t.grammarPointId)
      .where(sql`${t.grammarPointId} is not null`),
    check(
      "bookmark_one_item_chk",
      sql`num_nonnulls(${t.questionId}, ${t.vocabularyId}, ${t.kanjiLiteral}, ${t.grammarPointId}) = 1`,
    ),
  ],
);

export const progressStatus = pgEnum("progress_status", [
  "started",
  "completed",
]);

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: userRef(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lesson.id, { onDelete: "cascade" }),
    status: progressStatus("status").notNull().default("started"),
    completedAt: at("completed_at"),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] })],
);

/** Tổng hợp theo ngày, dùng cho chuỗi ngày học và biểu đồ. */
export const studyDay = pgTable(
  "study_day",
  {
    userId: userRef(),
    day: date("day").notNull(),
    seconds: integer("seconds").notNull().default(0),
    reviews: integer("reviews").notNull().default(0),
    answers: integer("answers").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);
