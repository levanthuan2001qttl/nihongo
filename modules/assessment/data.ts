import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db/client";
import { findPracticeQuestions } from "./queries";

export const examCacheTag = (slug: string) => `exam:${slug}`;

/**
 * Đọc có bộ nhớ đệm. Khi trang quản trị xuất bản nội dung, gọi
 * updateTag(examCacheTag(slug)) để đọc lại ngay.
 */
export async function getPracticeQuestions(slug: string) {
  "use cache";
  cacheTag(examCacheTag(slug));
  cacheLife("minutes");
  return findPracticeQuestions(getDb(), slug);
}
