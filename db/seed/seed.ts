import { createHash } from "node:crypto";
import { eq, max, sql } from "drizzle-orm";
import { z } from "zod";
import {
  examContentSchema,
  type ExamContent,
  type QuestionContent,
} from "@/modules/assessment/content-schema";
import { QUESTION_TYPES } from "@/shared/jlpt/question-types";
import type { Db } from "../client";
import {
  contentSource,
  exam,
  examItem,
  examSection,
  question,
  questionRevision,
} from "../schema";

const sourceSchema = z.array(
  z.object({
    code: z.string(),
    name: z.string(),
    homepageUrl: z.url().optional(),
    license: z.string(),
    licenseUrl: z.url().optional(),
    attribution: z.string(),
    licenseVerified: z.boolean(),
    refreshEveryDays: z.number().int().positive().optional(),
    notes: z.string().optional(),
  }),
);

export type SourceSeed = z.infer<typeof sourceSchema>[number];

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

function hashContent(q: QuestionContent): string {
  const content = [
    q.instruction.ja,
    q.instruction.vi,
    q.stem,
    q.choices,
    q.answer,
    q.explanation.translation,
    q.explanation.analysis,
    q.explanation.tip,
  ];
  return createHash("sha256").update(JSON.stringify(content)).digest("hex");
}

/** Trả về mã phiên bản đang xuất bản. Nội dung đổi thì thêm phiên bản mới. */
async function upsertQuestion(tx: Tx, q: QuestionContent, sourceId: string) {
  const classification = {
    level: q.level,
    type: q.type,
    section: QUESTION_TYPES[q.type].section,
  };
  const [row] = await tx
    .insert(question)
    .values({ externalKey: q.key, sourceId, ...classification })
    .onConflictDoUpdate({
      target: question.externalKey,
      set: { ...classification, updatedAt: sql`now()` },
    })
    .returning();

  const contentHash = hashContent(q);
  if (row.publishedRevisionId) {
    const [current] = await tx
      .select({
        contentHash: questionRevision.contentHash,
        createdBy: questionRevision.createdBy,
      })
      .from(questionRevision)
      .where(eq(questionRevision.id, row.publishedRevisionId));
    // Giữ bản người biên tập đã sửa, dữ liệu gốc không được ghi đè lên.
    if (current.contentHash === contentHash || current.createdBy !== null) {
      return row.publishedRevisionId;
    }
  }

  const [{ latest }] = await tx
    .select({ latest: max(questionRevision.version) })
    .from(questionRevision)
    .where(eq(questionRevision.questionId, row.id));

  const [revision] = await tx
    .insert(questionRevision)
    .values({
      questionId: row.id,
      version: (latest ?? 0) + 1,
      instructionJa: q.instruction.ja,
      instructionVi: q.instruction.vi,
      stem: q.stem,
      choices: q.choices,
      answerIndex: q.answer,
      explanation: q.explanation,
      contentHash,
    })
    .returning({ id: questionRevision.id });

  await tx
    .update(question)
    .set({ publishedRevisionId: revision.id, status: "published" })
    .where(eq(question.id, row.id));

  return revision.id;
}

export async function seedSources(db: Db, input: unknown) {
  for (const source of sourceSchema.parse(input)) {
    await db
      .insert(contentSource)
      .values(source)
      .onConflictDoUpdate({
        target: contentSource.code,
        set: { ...source, updatedAt: sql`now()` },
      });
  }
}

/** Chạy lại nhiều lần cho cùng kết quả. */
export async function seedExam(db: Db, input: unknown) {
  const content: ExamContent = examContentSchema.parse(input);

  await db.transaction(async (tx) => {
    const [source] = await tx
      .select({ id: contentSource.id })
      .from(contentSource)
      .where(eq(contentSource.code, content.sourceCode));
    if (!source) throw new Error(`Chưa có nguồn "${content.sourceCode}"`);

    const values = { ...content.exam, sourceId: source.id };
    const [examRow] = await tx
      .insert(exam)
      // Chỉ đề mới được xuất bản. Đề đã lưu trữ thì giữ nguyên trạng thái.
      .values({ ...values, status: "published" })
      .onConflictDoUpdate({
        target: exam.slug,
        set: { ...values, updatedAt: sql`now()` },
      })
      .returning({ id: exam.id });

    for (const [index, section] of content.sections.entries()) {
      const sectionValues = {
        title: section.title,
        durationSeconds: section.durationSeconds,
      };
      // Giữ nguyên mã phần thi vì bài làm cũ trỏ tới nó.
      const [sectionRow] = await tx
        .insert(examSection)
        .values({ examId: examRow.id, position: index + 1, ...sectionValues })
        .onConflictDoUpdate({
          target: [examSection.examId, examSection.position],
          set: sectionValues,
        })
        .returning({ id: examSection.id });

      const revisionIds: string[] = [];
      for (const item of section.questions) {
        revisionIds.push(await upsertQuestion(tx, item, source.id));
      }

      await tx.delete(examItem).where(eq(examItem.sectionId, sectionRow.id));
      await tx.insert(examItem).values(
        revisionIds.map((revisionId, i) => ({
          sectionId: sectionRow.id,
          position: i + 1,
          revisionId,
        })),
      );
    }
  });
}
