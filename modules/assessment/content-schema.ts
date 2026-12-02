import { z } from "zod";
import { LEVELS } from "@/shared/jlpt/levels";
import { QUESTION_TYPE_CODES } from "@/shared/jlpt/question-types";
import { baseText, parseMarkup, type Segment } from "@/shared/japanese/furigana";

/**
 * Quy tắc nội dung câu hỏi. Dùng chung cho dữ liệu mồi, kiểm thử và trang
 * quản trị sau này, để mọi đường nhập nội dung chịu cùng một bộ kiểm tra.
 */
const text = z.string().trim().min(1);

const hasRuby = (segments: Segment[]): boolean =>
  segments.some(
    (s) => s.kind === "ruby" || (s.kind === "target" && hasRuby(s.children)),
  );

export const questionContentSchema = z
  .object({
    key: z.string().regex(/^[a-z0-9-]+$/),
    level: z.enum(LEVELS),
    type: z.enum(QUESTION_TYPE_CODES),
    instruction: z.object({ ja: text, vi: text }),
    stem: text,
    choices: z.array(text).min(3).max(4),
    answer: z.number().int().min(0),
    explanation: z.object({ translation: text, analysis: text, tip: text }),
  })
  .superRefine((q, ctx) => {
    const fail = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });

    if (q.answer >= q.choices.length) {
      return fail("answer", "Đáp án nằm ngoài danh sách lựa chọn");
    }
    if (new Set(q.choices).size !== q.choices.length) {
      fail("choices", "Có lựa chọn bị trùng");
    }
    for (const value of [q.stem, ...q.choices]) {
      if (/[{}|_]/.test(baseText(parseMarkup(value)))) {
        fail("stem", `Cú pháp đánh dấu viết sai: ${value}`);
      }
    }

    if (q.type === "kanji_reading") {
      const target = parseMarkup(q.stem).find((s) => s.kind === "target");
      if (!target) fail("stem", "Thiếu phần gạch chân");
      else if (hasRuby([target])) {
        fail("stem", "Furigana trên từ được hỏi làm lộ cách đọc");
      }
      if (q.stem.includes(q.choices[q.answer])) {
        fail("stem", "Đề bài chứa sẵn cách đọc đúng");
      }
    }

    if (q.type === "orthography") {
      const kanji = q.choices[q.answer].match(/[㐀-鿿]/g) ?? [];
      if (kanji.some((c) => q.stem.includes(c))) {
        fail("stem", "Đề bài chứa sẵn chữ Hán cần chọn");
      }
      if (q.choices.some((c) => hasRuby(parseMarkup(c)))) {
        fail("choices", "Furigana trên lựa chọn làm lộ đáp án");
      }
    }
  });

export type QuestionContent = z.infer<typeof questionContentSchema>;

export const examContentSchema = z
  .object({
    sourceCode: text,
    exam: z.object({
      slug: z.string().regex(/^[a-z0-9-]+$/),
      level: z.enum(LEVELS),
      kind: z.enum(["trial", "diagnostic", "mini", "full"]),
      title: text,
    }),
    sections: z
      .array(
        z.object({
          title: text,
          durationSeconds: z.number().int().positive().nullable(),
          questions: z.array(questionContentSchema).min(1),
        }),
      )
      .min(1),
  })
  .superRefine((content, ctx) => {
    const keys = content.sections.flatMap((s) => s.questions.map((q) => q.key));
    if (new Set(keys).size !== keys.length) {
      ctx.addIssue({ code: "custom", message: "Mã câu hỏi bị trùng" });
    }
  });

export type ExamContent = z.infer<typeof examContentSchema>;
