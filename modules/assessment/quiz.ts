import type { Question } from "./types";

export interface QuizState {
  index: number;
  /** null nghĩa là chưa trả lời. */
  answers: (number | null)[];
  finished: boolean;
}

export type QuizAction =
  | { type: "answer"; choice: number }
  | { type: "next" }
  | { type: "restart" };

export function createQuiz(total: number): QuizState {
  return { index: 0, answers: Array(total).fill(null), finished: false };
}

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case "answer": {
      // Đã chọn rồi thì không được đổi, vì lời giải đã hiện.
      if (state.finished || state.answers[state.index] !== null) return state;
      const answers = state.answers.slice();
      answers[state.index] = action.choice;
      return { ...state, answers };
    }
    case "next": {
      if (state.finished || state.answers[state.index] === null) return state;
      if (state.index === state.answers.length - 1) {
        return { ...state, finished: true };
      }
      return { ...state, index: state.index + 1 };
    }
    case "restart":
      return createQuiz(state.answers.length);
  }
}

export function countCorrect(
  questions: Question[],
  answers: QuizState["answers"],
): number {
  return questions.filter((question, i) => answers[i] === question.answer)
    .length;
}
