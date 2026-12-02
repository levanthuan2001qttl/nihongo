import { describe, expect, it } from "vitest";
import n5Try from "@/db/seed/data/n5-try.json";
import {
  examContentSchema,
  questionContentSchema,
  type QuestionContent,
} from "@/modules/assessment/content-schema";
import { TRIAL } from "@/modules/assessment/trial";

const content = examContentSchema.parse(n5Try);
const questions = content.sections.flatMap((section) => section.questions);
const byType = (type: QuestionContent["type"]) =>
  questions.find((q) => q.type === type)!;

const rejects = (question: unknown) =>
  expect(questionContentSchema.safeParse(question).success).toBe(false);

describe("dữ liệu gốc N5", () => {
  it("đúng quy tắc nội dung và khớp số câu làm thử", () => {
    expect(content.exam.slug).toBe(TRIAL.examSlug);
    expect(questions).toHaveLength(TRIAL.questionCount);
  });
});

describe("quy tắc câu hỏi", () => {
  const base = byType("grammar_form");

  it("chặn đáp án ngoài phạm vi và lựa chọn trùng", () => {
    rejects({ ...base, answer: 4 });
    rejects({ ...base, choices: ["で", "で", "に", "が"] });
    rejects({ ...base, choices: ["で", "を"] });
  });

  it("chặn cú pháp furigana viết sai", () => {
    rejects({ ...base, stem: "{学校}へ" });
  });

  it("chặn furigana làm lộ cách đọc", () => {
    const question = byType("kanji_reading");
    rejects({ ...question, stem: "__{天気|てんき}__が いいですね。" });
    rejects({ ...question, stem: "天気が いいですね。" });
  });

  it("chặn đề bài lộ chữ Hán cần chọn", () => {
    const question = byType("orthography");
    rejects({ ...question, stem: "読書: __よみます__" });
    rejects({
      ...question,
      choices: ["{話|はな}します", ...question.choices.slice(1)],
    });
  });
});
