import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { learnerProfile } from "@/db/schema";
import { DEFAULT_PROFILE, type Profile, type ProfileInput } from "./profile";

/** Hồ sơ của người học; chưa lưu lần nào thì trả mặc định. */
export async function findProfile(db: Db, userId: string): Promise<Profile> {
  const [row] = await db
    .select({
      targetLevel: learnerProfile.targetLevel,
      examDate: learnerProfile.examDate,
      dailyMinutes: learnerProfile.dailyMinutes,
    })
    .from(learnerProfile)
    .where(eq(learnerProfile.userId, userId));
  return row ?? DEFAULT_PROFILE;
}

export async function saveProfile(db: Db, userId: string, input: ProfileInput) {
  await db
    .insert(learnerProfile)
    .values({ userId, ...input })
    // $onUpdate của lược đồ không chạy ở nhánh ON CONFLICT, nên đặt tay.
    .onConflictDoUpdate({
      target: learnerProfile.userId,
      set: { ...input, updatedAt: new Date() },
    });
}
