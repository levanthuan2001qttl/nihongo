import { z } from "zod";
import { LEVELS, type Level } from "@/shared/jlpt/levels";

/** Giới hạn khớp ràng buộc learner_daily_minutes_chk trong cơ sở dữ liệu. */
export const DAILY_MINUTES = { min: 5, max: 600, default: 20 } as const;

export interface Profile {
  targetLevel: Level;
  /** Ngày thi dạng YYYY-MM-DD, null nếu chưa đặt. */
  examDate: string | null;
  dailyMinutes: number;
}

export const DEFAULT_PROFILE: Profile = {
  targetLevel: "N5",
  examDate: null,
  dailyMinutes: DAILY_MINUTES.default,
};

/** Dữ liệu từ biểu mẫu: ô ngày để trống nghĩa là chưa đặt ngày thi. */
export const profileInputSchema = z.object({
  targetLevel: z.enum(LEVELS, { error: "Chọn một cấp độ trong danh sách." }),
  examDate: z
    .union([z.literal(""), z.iso.date({ error: "Ngày thi chưa hợp lệ." })])
    .transform((value) => (value === "" ? null : value)),
  dailyMinutes: z.coerce
    .number({ error: "Nhập số phút mỗi ngày." })
    .int({ error: "Số phút phải là số nguyên." })
    .min(DAILY_MINUTES.min, { error: `Ít nhất ${DAILY_MINUTES.min} phút mỗi ngày.` })
    .max(DAILY_MINUTES.max, { error: `Nhiều nhất ${DAILY_MINUTES.max} phút mỗi ngày.` }),
});

export type ProfileInput = z.output<typeof profileInputSchema>;

export type ProfileFormState =
  | { status: "idle" }
  | { status: "saved" }
  | {
      status: "error";
      message: string;
      fields?: Partial<Record<keyof Profile, string>>;
    };
