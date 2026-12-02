import { and, asc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  exam,
  examItem,
  examSection,
  question,
  questionRevision,
} from "@/db/schema";
import type { Question } from "./types";

/**
 * Câu hỏi của một đề đã xuất bản, theo thứ tự phần và vị trí.
 * Kết quả có đáp án: chỉ dùng cho luyện tập và làm thử.
 */
export async function findPracticeQuestions(
  db: Db,
  examSlug: string,
): Promise<Question[]> {
  const rows = await db
    .select({
      key: question.externalKey,
      level: question.level,
      type: question.type,
      revision: questionRevision,
    })
    .from(exam)
    .innerJoin(examSection, eq(examSection.examId, exam.id))
    .innerJoin(examItem, eq(examItem.sectionId, examSection.id))
    .innerJoin(questionRevision, eq(questionRevision.id, examItem.revisionId))
    .innerJoin(question, eq(question.id, questionRevision.questionId))
    .where(
      and(
        eq(exam.slug, examSlug),
        eq(exam.status, "published"),
        // Câu bị gỡ sau khi đề xuất bản thì không hiện nữa.
        eq(question.status, "published"),
      ),
    )
    .orderBy(asc(examSection.position), asc(examItem.position));

  return rows.map(({ key, level, type, revision }) => ({
    id: key,
    level,
    type,
    instruction: { ja: revision.instructionJa, vi: revision.instructionVi },
    stem: revision.stem,
    choices: revision.choices,
    answer: revision.answerIndex,
    explanation: revision.explanation,
  }));
}
