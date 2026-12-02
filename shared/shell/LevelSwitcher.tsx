import { LEVELS, type Level } from "@/shared/jlpt/levels";

const AVAILABLE: Level[] = ["N5"];

/** Hiện chỉ có N5. Khi thêm cấp mới, chuyển thành component chọn được. */
export function LevelSwitcher() {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-muted">Cấp độ</p>
      <ul className="grid grid-cols-5 gap-1 rounded-xl bg-sunken p-1">
        {LEVELS.map((level) => {
          const available = AVAILABLE.includes(level);
          return (
            <li
              key={level}
              aria-current={available ? "true" : undefined}
              title={available ? undefined : `${level}: sắp có`}
              className={`rounded-lg py-1.5 text-center text-sm font-bold ${
                available ? "bg-surface text-primary shadow-sm" : "text-muted/60"
              }`}
            >
              {level}
              {!available && <span className="sr-only"> (sắp có)</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
