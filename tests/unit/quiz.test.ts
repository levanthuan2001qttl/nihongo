import { describe, expect, it } from "vitest";
import {
  countCorrect,
  createQuiz,
  quizReducer,
} from "@/modules/assessment/quiz";
import type { Question } from "@/modules/assessment/types";

describe("quizReducer", () => {
  it("không cho đổi đáp án sau khi đã chọn", () => {
    const first = quizReducer(createQuiz(2), { type: "answer", choice: 1 });
    const second = quizReducer(first, { type: "answer", choice: 2 });
    expect(second.answers).toEqual([1, null]);
  });

  it("không sang câu khi chưa trả lời", () => {
    expect(quizReducer(createQuiz(2), { type: "next" }).index).toBe(0);
  });

  it("kết thúc sau câu cuối và làm lại được", () => {
    let state = createQuiz(2);
    for (const choice of [0, 3]) {
      state = quizReducer(state, { type: "answer", choice });
      state = quizReducer(state, { type: "next" });
    }
    expect(state).toEqual({ index: 1, answers: [0, 3], finished: true });
    expect(quizReducer(state, { type: "restart" })).toEqual(createQuiz(2));
  });

  it("đếm số câu đúng", () => {
    const questions = [0, 1, 2].map((answer) => ({ answer }) as Question);
    expect(countCorrect(questions, [3, 1, 2])).toBe(2);
  });
});
