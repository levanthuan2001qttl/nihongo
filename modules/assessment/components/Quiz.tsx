"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useLayoutEffect, useReducer, useRef } from "react";
import { createQuiz, quizReducer } from "@/modules/assessment/quiz";
import type { Question } from "@/modules/assessment/types";
import { useFurigana } from "@/shared/settings/use-furigana";
import { Explanation } from "./Explanation";
import { QuestionCard } from "./QuestionCard";
import { ResultSummary } from "./ResultSummary";

export function Quiz({ questions }: { questions: Question[] }) {
  const [state, dispatch] = useReducer(quizReducer, questions.length, createQuiz);
  const [furigana] = useFurigana();
  const nextButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousIndex = useRef(state.index);

  const question = questions[state.index];
  const selected = state.answers[state.index];
  const answered = selected !== null;
  const done = state.answers.filter((answer) => answer !== null).length;
  const isLast = state.index === questions.length - 1;
  const choiceCount = question.choices.length;

  useEffect(() => {
    if (state.finished) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const choice = ["1", "2", "3", "4"].indexOf(event.key);
      if (choice !== -1 && choice < choiceCount) {
        dispatch({ type: "answer", choice });
      } else if (event.key === "Enter" && event.target === document.body) {
        // Nút đang được chọn đã tự xử lý Enter, ở đây chỉ lo phần còn lại.
        dispatch({ type: "next" });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.finished, choiceCount]);

  // Trả lời xong thì đưa tiêu điểm tới nút tiếp theo, không cuộn trang.
  useEffect(() => {
    if (answered) nextButton.current?.focus({ preventScroll: true });
  }, [answered, state.index]);

  // Sang câu khác thì về đầu trang và đọc lại tiêu đề.
  useEffect(() => {
    if (previousIndex.current === state.index) return;
    previousIndex.current = state.index;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [state.index]);

  // Next.js giữ trạng thái trang khi chuyển đi nơi khác. Bài làm dở thì giữ,
  // còn bài đã xong thì làm mới để lần sau vào là bắt đầu lại.
  useLayoutEffect(() => {
    if (!state.finished) return;
    return () => dispatch({ type: "restart" });
  }, [state.finished]);

  return (
    <div data-furigana={furigana ? "on" : "off"}>
      {state.finished ? (
        <ResultSummary
          questions={questions}
          answers={state.answers}
          onRestart={() => dispatch({ type: "restart" })}
        />
      ) : (
        <>
          <h1
            ref={heading}
            tabIndex={-1}
            className="mb-2 text-sm font-bold text-muted outline-none"
          >
            Câu {state.index + 1}/{questions.length}
          </h1>
          <div className="card space-y-5 p-5 sm:p-7">
            <div
              role="progressbar"
              aria-label="Số câu đã trả lời"
              aria-valuemin={0}
              aria-valuemax={questions.length}
              aria-valuenow={done}
              className="h-1.5 overflow-hidden rounded-full bg-sunken"
            >
              <div
                className="h-full bg-primary transition-[width]"
                style={{ width: `${(done / questions.length) * 100}%` }}
              />
            </div>

            <QuestionCard
              key={question.id}
              question={question}
              selected={selected}
              onSelect={(choice) => dispatch({ type: "answer", choice })}
            />

            <p
              aria-live="polite"
              className={`font-bold ${
                selected === question.answer ? "text-success" : "text-danger"
              }`}
            >
              {answered &&
                (selected === question.answer
                  ? "Chính xác!"
                  : `Chưa đúng. Đáp án là ${question.answer + 1}.`)}
            </p>

            {answered ? (
              <>
                <Explanation explanation={question.explanation} />
                <button
                  ref={nextButton}
                  type="button"
                  onClick={() => dispatch({ type: "next" })}
                  className="btn btn-primary w-full"
                >
                  {isLast ? "Xem kết quả" : "Câu tiếp theo"}
                  <ArrowRight aria-hidden className="size-5" />
                </button>
              </>
            ) : (
              <p className="hidden text-sm text-muted sm:block">
                Bấm phím <kbd>1</kbd>–<kbd>{choiceCount}</kbd> để chọn,{" "}
                <kbd>Enter</kbd> để sang câu.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
