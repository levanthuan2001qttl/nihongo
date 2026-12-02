/**
 * Nguồn duy nhất cho quy tắc thi JLPT.
 *
 * Thời gian và điểm đỗ lấy từ tài liệu tổng hợp lại của bên thứ ba, vì trang
 * jlpt.jp không truy cập được lúc khảo sát (12/2026). Đối chiếu với
 * https://www.jlpt.jp/e/guideline/testsections.html trước khi công bố.
 */
export const LEVELS = ["N5", "N4", "N3", "N2", "N1"] as const;
export type Level = (typeof LEVELS)[number];

export const SCORE_GROUPS = [
  "language_knowledge",
  "reading",
  "language_reading",
  "listening",
] as const;
export type ScoreGroup = (typeof SCORE_GROUPS)[number];

export interface ScoreRule {
  group: ScoreGroup;
  max: number;
  /** Điểm liệt: thấp hơn mức này là trượt dù tổng điểm đủ. */
  min: number;
}

export interface LevelRule {
  totalMax: number;
  passTotal: number;
  scores: ScoreRule[];
  /** Số phút của từng ca thi, theo thứ tự. */
  sessionMinutes: number[];
}

const THREE_GROUPS: ScoreRule[] = [
  { group: "language_knowledge", max: 60, min: 19 },
  { group: "reading", max: 60, min: 19 },
  { group: "listening", max: 60, min: 19 },
];

const TWO_GROUPS: ScoreRule[] = [
  { group: "language_reading", max: 120, min: 38 },
  { group: "listening", max: 60, min: 19 },
];

export const LEVEL_RULES: Record<Level, LevelRule> = {
  N5: { totalMax: 180, passTotal: 80, scores: TWO_GROUPS, sessionMinutes: [20, 40, 30] },
  N4: { totalMax: 180, passTotal: 90, scores: TWO_GROUPS, sessionMinutes: [25, 55, 35] },
  N3: { totalMax: 180, passTotal: 95, scores: THREE_GROUPS, sessionMinutes: [30, 70, 40] },
  N2: { totalMax: 180, passTotal: 90, scores: THREE_GROUPS, sessionMinutes: [105, 50] },
  N1: { totalMax: 180, passTotal: 100, scores: THREE_GROUPS, sessionMinutes: [110, 55] },
};

/** Đỗ khi đạt cả tổng điểm lẫn điểm tối thiểu của mọi nhóm. */
export function isPassing(
  level: Level,
  scores: Partial<Record<ScoreGroup, number>>,
): boolean {
  const rule = LEVEL_RULES[level];
  let total = 0;
  for (const { group, min } of rule.scores) {
    const score = scores[group];
    if (score === undefined || score < min) return false;
    total += score;
  }
  return total >= rule.passTotal;
}
