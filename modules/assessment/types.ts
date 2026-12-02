import type { Level } from "@/shared/jlpt/levels";
import type { QuestionType } from "@/shared/jlpt/question-types";

export interface Explanation {
  translation: string;
  analysis: string;
  tip: string;
}

/**
 * Câu hỏi đưa xuống trình duyệt ở chế độ luyện tập.
 * Chế độ thi phải dùng kiểu khác, không kèm đáp án, và chấm ở máy chủ.
 */
export interface Question {
  id: string;
  level: Level;
  type: QuestionType;
  /** Câu lệnh tiếng Nhật, kèm bản tiếng Việt. */
  instruction: { ja: string; vi: string };
  /** Dùng cú pháp trong shared/japanese/furigana.ts */
  stem: string;
  choices: string[];
  /** Vị trí đáp án đúng, tính từ 0. */
  answer: number;
  explanation: Explanation;
}
