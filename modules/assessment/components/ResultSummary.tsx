import { Check, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { JpText } from "@/shared/japanese/JpText";
import { countCorrect, type QuizState } from "@/modules/assessment/quiz";
import type { Question } from "@/modules/assessment/types";
import { QUESTION_TYPES } from "@/shared/jlpt/question-types";
import { Explanation } from "./Explanation";

export function ResultSummary({
  questions,
  answers,
  onRestart,
}: {
  questions: Question[];
  answers: QuizState["answers"];
  onRestart: () => void;
}) {
  const correct = countCorrect(questions, answers);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="space-y-4">
      <section className="card space-y-4 p-6 text-center">
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-2xl font-bold outline-none"
        >
          Bạn đúng {correct}/{questions.length} câu
        </h1>
        <p className="text-muted">
          {questions.length} câu chưa đủ để đánh giá trình độ. Hãy xem lại lời
          giải của từng câu bên dưới.
        </p>
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <button type="button" onClick={onRestart} className="btn btn-primary">
            <RotateCcw aria-hidden className="size-5" />
            Làm lại
          </button>
          <Link href="/hom-nay" className="btn btn-secondary">
            Về trang Hôm nay
          </Link>
        </div>
      </section>

      <ol className="space-y-2">
        {questions.map((question, index) => {
          const isCorrect = answers[index] === question.answer;
          return (
            <li key={question.id} className="card overflow-hidden">
              <details>
                <summary className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3">
                  {isCorrect ? (
                    <Check aria-hidden className="size-5 text-success" />
                  ) : (
                    <X aria-hidden className="size-5 text-danger" />
                  )}
                  <span className="flex-1 font-semibold">
                    Câu {index + 1} · {QUESTION_TYPES[question.type].vi}
                  </span>
                  <span className="text-sm text-muted">
                    {isCorrect ? "Đúng" : "Sai"}
                  </span>
                </summary>
                <div className="space-y-3 border-t border-border p-4">
                  <p>
                    <JpText text={question.stem} className="jp-reading" />
                  </p>
                  <p>
                    Đáp án đúng:{" "}
                    <JpText
                      text={question.choices[question.answer]}
                      className="jp-reading font-bold text-success"
                    />
                  </p>
                  <Explanation explanation={question.explanation} />
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
