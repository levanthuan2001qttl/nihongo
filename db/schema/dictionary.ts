import { sql } from "drizzle-orm";
import {
  boolean,
  check,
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
import { at, createdAt, primaryId, updatedAt } from "./columns";
import { contentOrigin, jlptLevel, publishStatus, reviewStatus } from "./enums";
import { mediaAsset, sourceRef } from "./sources";

const mediaRef = (name: string) =>
  uuid(name).references(() => mediaAsset.id, { onDelete: "set null" });

export const vocabulary = pgTable(
  "vocabulary",
  {
    id: primaryId(),
    sourceId: sourceRef().notNull(),
    /** Mã ở nguồn gốc, ví dụ ent_seq của JMdict. Dùng để cập nhật định kỳ. */
    externalId: text("external_id").notNull(),
    headword: text("headword").notNull(),
    reading: text("reading").notNull(),
    partOfSpeech: text("part_of_speech").array().notNull().default(sql`'{}'`),
    isCommon: boolean("is_common").notNull().default(false),
    /** Cấp JLPT là ước đoán của cộng đồng, đến từ nguồn khác. */
    level: jlptLevel("level"),
    levelSourceId: sourceRef("level_source_id"),
    hanViet: text("han_viet"),
    hanVietOrigin: contentOrigin("han_viet_origin"),
    audioAssetId: mediaRef("audio_asset_id"),
    status: publishStatus("status").notNull().default("draft"),
    /** Nguồn đã bỏ mục này. Không xóa vì người học có thể đang ôn. */
    removedAtSource: at("removed_at_source"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("vocabulary_source_external_unq").on(t.sourceId, t.externalId),
    index("vocabulary_level_idx").on(t.level, t.status),
    index("vocabulary_headword_idx").on(t.headword),
    index("vocabulary_reading_idx").on(t.reading),
  ],
);

/** Cách viết khác của một từ, phục vụ tra cứu. */
export const vocabularyForm = pgTable(
  "vocabulary_form",
  {
    vocabularyId: uuid("vocabulary_id")
      .notNull()
      .references(() => vocabulary.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    isKana: boolean("is_kana").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.vocabularyId, t.text] }),
    index("vocabulary_form_text_idx").on(t.text),
  ],
);

/** Nghĩa theo từng ngôn ngữ. Nghĩa tiếng Việt có nguồn và trạng thái duyệt riêng. */
export const vocabularySense = pgTable(
  "vocabulary_sense",
  {
    id: primaryId(),
    vocabularyId: uuid("vocabulary_id")
      .notNull()
      .references(() => vocabulary.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    position: smallint("position").notNull(),
    glosses: text("glosses").array().notNull(),
    sourceId: sourceRef().notNull(),
    origin: contentOrigin("origin").notNull(),
    reviewStatus: reviewStatus("review_status").notNull().default("unreviewed"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("vocabulary_sense_unq").on(t.vocabularyId, t.locale, t.position),
    check("vocabulary_sense_locale_chk", sql`${t.locale} in ('vi', 'en')`),
    check("vocabulary_sense_glosses_chk", sql`cardinality(${t.glosses}) > 0`),
  ],
);

export const kanji = pgTable(
  "kanji",
  {
    literal: text("literal").primaryKey(),
    sourceId: sourceRef().notNull(),
    level: jlptLevel("level"),
    levelSourceId: sourceRef("level_source_id"),
    onyomi: text("onyomi").array().notNull().default(sql`'{}'`),
    kunyomi: text("kunyomi").array().notNull().default(sql`'{}'`),
    meaningsEn: text("meanings_en").array().notNull().default(sql`'{}'`),
    meaningVi: text("meaning_vi"),
    meaningViOrigin: contentOrigin("meaning_vi_origin"),
    hanViet: text("han_viet").array().notNull().default(sql`'{}'`),
    hanVietSourceId: sourceRef("han_viet_source_id"),
    hanVietReview: reviewStatus("han_viet_review").notNull().default("unreviewed"),
    strokeCount: smallint("stroke_count"),
    radical: smallint("radical"),
    schoolGrade: smallint("school_grade"),
    frequencyRank: integer("frequency_rank"),
    strokeAssetId: mediaRef("stroke_asset_id"),
    status: publishStatus("status").notNull().default("draft"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("kanji_level_idx").on(t.level, t.status),
    check("kanji_literal_chk", sql`char_length(${t.literal}) = 1`),
  ],
);

export const vocabularyKanji = pgTable(
  "vocabulary_kanji",
  {
    vocabularyId: uuid("vocabulary_id")
      .notNull()
      .references(() => vocabulary.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    kanjiLiteral: text("kanji_literal")
      .notNull()
      .references(() => kanji.literal, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.vocabularyId, t.position] }),
    index("vocabulary_kanji_literal_idx").on(t.kanjiLiteral),
  ],
);

export const grammarPoint = pgTable(
  "grammar_point",
  {
    id: primaryId(),
    slug: text("slug").notNull().unique(),
    level: jlptLevel("level").notNull(),
    pattern: text("pattern").notNull(),
    structure: text("structure"),
    meaningVi: text("meaning_vi").notNull(),
    explanationVi: text("explanation_vi"),
    sourceId: sourceRef().notNull(),
    status: publishStatus("status").notNull().default("draft"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("grammar_point_level_idx").on(t.level, t.status)],
);

export const exampleSentence = pgTable(
  "example_sentence",
  {
    id: primaryId(),
    sourceId: sourceRef().notNull(),
    externalId: text("external_id"),
    /** Có thể dùng cú pháp furigana. */
    textJa: text("text_ja").notNull(),
    textVi: text("text_vi"),
    textViOrigin: contentOrigin("text_vi_origin"),
    credit: text("credit"),
    audioAssetId: mediaRef("audio_asset_id"),
    status: publishStatus("status").notNull().default("draft"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("example_source_external_idx")
      .on(t.sourceId, t.externalId)
      .where(sql`${t.externalId} is not null`),
  ],
);

export const vocabularyExample = pgTable(
  "vocabulary_example",
  {
    vocabularyId: uuid("vocabulary_id")
      .notNull()
      .references(() => vocabulary.id, { onDelete: "cascade" }),
    exampleId: uuid("example_id")
      .notNull()
      .references(() => exampleSentence.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.vocabularyId, t.exampleId] })],
);

export const grammarExample = pgTable(
  "grammar_example",
  {
    grammarPointId: uuid("grammar_point_id")
      .notNull()
      .references(() => grammarPoint.id, { onDelete: "cascade" }),
    exampleId: uuid("example_id")
      .notNull()
      .references(() => exampleSentence.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.grammarPointId, t.exampleId] })],
);

export const lessonCategory = pgEnum("lesson_category", [
  "vocabulary",
  "kanji",
  "grammar",
  "reading",
  "listening",
  "strategy",
]);

export type LessonBlock =
  | { type: "text"; markdown: string }
  | { type: "example"; exampleId: string }
  | { type: "quiz"; questionId: string };

export const lesson = pgTable(
  "lesson",
  {
    id: primaryId(),
    slug: text("slug").notNull().unique(),
    level: jlptLevel("level").notNull(),
    category: lessonCategory("category").notNull(),
    title: text("title").notNull(),
    summary: text("summary"),
    body: jsonb("body").$type<LessonBlock[]>().notNull(),
    position: integer("position").notNull().default(0),
    sourceId: sourceRef().notNull(),
    status: publishStatus("status").notNull().default("draft"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("lesson_listing_idx").on(t.level, t.category, t.position)],
);

/** Mục kiến thức mà một bài học dạy. Đúng một trong ba cột được điền. */
export const lessonItem = pgTable(
  "lesson_item",
  {
    id: primaryId(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lesson.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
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
    unique("lesson_item_position_unq").on(t.lessonId, t.position),
    check(
      "lesson_item_one_target_chk",
      sql`num_nonnulls(${t.vocabularyId}, ${t.kanjiLiteral}, ${t.grammarPointId}) = 1`,
    ),
  ],
);
