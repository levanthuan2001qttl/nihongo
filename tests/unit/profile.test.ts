import { describe, expect, it } from "vitest";
import {
  DAILY_MINUTES,
  DEFAULT_PROFILE,
  profileInputSchema,
} from "@/modules/learner/profile";

const valid = { targetLevel: "N4", examDate: "2027-07-04", dailyMinutes: "30" };

describe("hồ sơ học", () => {
  it("nhận dữ liệu biểu mẫu hợp lệ và đổi số phút từ chuỗi sang số", () => {
    expect(profileInputSchema.parse(valid)).toEqual({
      targetLevel: "N4",
      examDate: "2027-07-04",
      dailyMinutes: 30,
    });
  });

  it("ô ngày thi để trống nghĩa là chưa đặt", () => {
    expect(profileInputSchema.parse({ ...valid, examDate: "" }).examDate).toBeNull();
  });

  it.each([
    ["cấp độ lạ", { targetLevel: "N9" }],
    ["cấp độ để trống", { targetLevel: "" }],
    ["ngày không có thật", { examDate: "2027-02-30" }],
    ["ngày sai định dạng", { examDate: "04/07/2027" }],
    ["số phút quá ít", { dailyMinutes: String(DAILY_MINUTES.min - 1) }],
    ["số phút quá nhiều", { dailyMinutes: String(DAILY_MINUTES.max + 1) }],
    ["số phút lẻ", { dailyMinutes: "12.5" }],
    ["số phút không phải số", { dailyMinutes: "nhiều" }],
  ])("từ chối %s", (_, change) => {
    expect(profileInputSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });

  it("giá trị mặc định nằm trong giới hạn của chính quy tắc", () => {
    const parsed = profileInputSchema.safeParse({
      ...DEFAULT_PROFILE,
      examDate: DEFAULT_PROFILE.examDate ?? "",
    });
    expect(parsed.success).toBe(true);
  });
});
