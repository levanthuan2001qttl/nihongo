import { describe, expect, it } from "vitest";
import { isPassing, LEVEL_RULES, LEVELS } from "@/shared/jlpt/levels";

describe("quy tắc điểm JLPT", () => {
  it.each(LEVELS)("%s: điểm tối đa các nhóm cộng đúng tổng", (level) => {
    const rule = LEVEL_RULES[level];
    const sum = rule.scores.reduce((total, score) => total + score.max, 0);
    expect(sum).toBe(rule.totalMax);
  });

  it("đỗ khi đạt cả tổng và từng nhóm", () => {
    expect(isPassing("N5", { language_reading: 60, listening: 20 })).toBe(true);
  });

  it("trượt khi đủ tổng nhưng dính điểm liệt", () => {
    expect(isPassing("N5", { language_reading: 110, listening: 18 })).toBe(false);
  });

  it("trượt khi thiếu tổng điểm hoặc thiếu một nhóm", () => {
    expect(isPassing("N5", { language_reading: 40, listening: 39 })).toBe(false);
    expect(isPassing("N3", { language_knowledge: 60, reading: 60 })).toBe(false);
  });
});
