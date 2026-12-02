import { Check, X } from "lucide-react";
import { JpText } from "@/shared/japanese/JpText";
import type { Question } from "@/modules/assessment/types";

const STYLE = {
  idle: "border-border bg-surface hover:border-primary hover:bg-primary-light",
  correct: "border-success bg-success-light",
  wrong: "border-danger bg-danger-light",
  dimmed: "border-border bg-surface opacity-55",
};

const BADGE = {
  idle: "bg-sunken text-muted",
  correct: "bg-success text-white",
  wrong: "bg-danger text-white",
  dimmed: "bg-sunken text-muted",
};

export function ChoiceList({
  question,
  selected,
  onSelect,
}: {
  question: Question;
  selected: number | null;
  onSelect: (choice: number) => void;
}) {
  const answered = selected !== null;

  return (
    <ol className="grid grid-cols-1 gap-2">
      {question.choices.map((choice, index) => {
        const state = !answered
          ? "idle"
          : index === question.answer
            ? "correct"
            : index === selected
              ? "wrong"
              : "dimmed";

        return (
          <li key={choice}>
            <button
              type="button"
              disabled={answered}
              onClick={() => onSelect(index)}
              data-state={state}
              className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-4 py-2 text-left transition-colors ${STYLE[state]}`}
            >
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${BADGE[state]}`}
              >
                {index + 1}
              </span>
              <JpText
                text={choice}
                className="jp-reading min-w-0 flex-1 wrap-anywhere"
              />
              {state === "correct" && (
                <>
                  <Check aria-hidden className="size-5 text-success" />
                  <span className="sr-only">Đáp án đúng</span>
                </>
              )}
              {state === "wrong" && (
                <>
                  <X aria-hidden className="size-5 text-danger" />
                  <span className="sr-only">Bạn chọn, chưa đúng</span>
                </>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
