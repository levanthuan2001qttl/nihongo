import { pgEnum } from "drizzle-orm/pg-core";
import { LEVELS, SCORE_GROUPS } from "@/shared/jlpt/levels";
import { QUESTION_TYPE_CODES, SECTIONS } from "@/shared/jlpt/question-types";

export const jlptLevel = pgEnum("jlpt_level", LEVELS);
export const jlptSection = pgEnum("jlpt_section", SECTIONS);
export const scoreGroup = pgEnum("score_group", SCORE_GROUPS);
export const questionType = pgEnum("question_type", QUESTION_TYPE_CODES);

/** Vòng đời nội dung do biên tập quản lý. */
export const publishStatus = pgEnum("publish_status", [
  "draft",
  "in_review",
  "published",
  "archived",
]);

/** Nội dung được tạo ra thế nào, để biết cái gì còn cần người duyệt. */
export const contentOrigin = pgEnum("content_origin", [
  "imported",
  "ai",
  "human",
]);

export const reviewStatus = pgEnum("review_status", [
  "unreviewed",
  "approved",
  "rejected",
]);
