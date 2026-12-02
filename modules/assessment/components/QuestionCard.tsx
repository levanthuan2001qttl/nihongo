import { JpText } from "@/shared/japanese/JpText";
import type { Question } from "@/modules/assessment/types";
import { QUESTION_TYPES } from "@/shared/jlpt/question-types";
import { ChoiceList } from "./ChoiceList";

export function QuestionCard({
  question,
  selected,
  onSelect,
}: {
  question: Question;
  selected: number | null;
  onSelect: (choice: number) => void;
}) {
  const type = QUESTION_TYPES[question.type];

  return (
    <div className="space-y-5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold tracking-wide text-primary">
        <span className="rounded-full bg-primary-light px-3 py-1">
          {question.level}
        </span>
        <span lang="ja">{type.ja}</span>
        <span className="text-muted">· {type.vi}</span>
      </p>

      <div>
        <p lang="ja" className="text-sm text-muted">
          {question.instruction.ja}
        </p>
        <p className="text-sm text-muted">{question.instruction.vi}</p>
      </div>

      <p>
        <JpText text={question.stem} className="jp-reading font-medium" />
      </p>

      <ChoiceList question={question} selected={selected} onSelect={onSelect} />
    </div>
  );
}
