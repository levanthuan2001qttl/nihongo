import { ViText } from "@/shared/japanese/JpText";
import type { Question } from "@/modules/assessment/types";

const ROWS = [
  ["translation", "Dịch nghĩa"],
  ["analysis", "Phân tích"],
  ["tip", "Mẹo nhớ"],
] as const;

export function Explanation({
  explanation,
}: {
  explanation: Question["explanation"];
}) {
  return (
    <dl className="space-y-3 rounded-2xl border border-border bg-sunken p-4 text-[0.9375rem]">
      {ROWS.map(([key, label]) => (
        <div key={key}>
          <dt className="inline font-bold">{label}: </dt>
          <dd className="inline">
            <ViText text={explanation[key]} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
