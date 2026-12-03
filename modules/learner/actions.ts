"use server";

import { z } from "zod";
import { getDb } from "@/db/client";
import { getViewer } from "@/modules/identity/session";
import {
  type Profile,
  type ProfileFormState,
  profileInputSchema,
} from "./profile";
import { saveProfile } from "./queries";

/**
 * Lưu hồ sơ học. Action gọi được trực tiếp từ bên ngoài nên tự kiểm tra
 * phiên và dữ liệu, không dựa vào việc nút bị ẩn trên giao diện.
 */
export async function saveProfileAction(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const viewer = await getViewer();
  if (!viewer) {
    return {
      status: "error",
      message: "Hãy tiếp tục với tư cách khách hoặc đăng nhập trước khi lưu.",
    };
  }

  const parsed = profileInputSchema.safeParse({
    targetLevel: formData.get("targetLevel"),
    examDate: formData.get("examDate") ?? "",
    dailyMinutes: formData.get("dailyMinutes"),
  });
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    const fields: Partial<Record<keyof Profile, string>> = {};
    for (const key of ["targetLevel", "examDate", "dailyMinutes"] as const) {
      const message = fieldErrors[key]?.[0];
      if (message) fields[key] = message;
    }
    return { status: "error", message: "Có thông tin chưa đúng.", fields };
  }

  try {
    await saveProfile(getDb(), viewer.id, parsed.data);
  } catch (error) {
    console.error("Không lưu được hồ sơ học", error);
    return { status: "error", message: "Chưa lưu được, vui lòng thử lại." };
  }
  return { status: "saved" };
}
