import { sql } from "drizzle-orm";
import type { Db } from "@/db/client";

/** Truy vấn trong một giao dịch (hoặc chính `db`). */
export type Tx = Pick<Db, "execute">;

/**
 * Bảng có khóa ngoại tới user.id mà hàm gộp KHÔNG chuyển, kèm lý do.
 * Có kiểm thử đối chiếu với cơ sở dữ liệu thật: thêm bảng dữ liệu học mới mà
 * quên khai báo ở đây hoặc ở `MERGED_TABLES` thì kiểm thử đỏ, để tiến độ của
 * khách không bị mất âm thầm khi họ đăng nhập.
 */
export const NOT_MERGED_TABLES = {
  session: "phiên đăng nhập, thuộc về từng thiết bị",
  account: "liên kết nhà cung cấp, tài khoản khách không có",
  audit_log: "nhật ký thao tác của nhân sự, khách không có",
  content_review: "lượt duyệt của nhân sự, khách không có",
  media_asset: "tệp do nhân sự tải lên, khách không có",
  question: "câu hỏi do nhân sự soạn, khách không có",
} as const;

export const MERGED_TABLES = [
  "learner_profile",
  "srs_card",
  "mistake",
  "bookmark",
  "lesson_progress",
  "study_day",
  "attempt",
  "ai_conversation",
  "ai_daily_quota",
  "ai_usage",
  "content_report",
] as const;

/**
 * Gộp tài khoản khách vào tài khoản đăng nhập rồi xóa tài khoản khách, trong
 * MỘT giao dịch: lỗi giữa chừng thì hoàn tác hết, dữ liệu khách còn nguyên.
 * Từ chối nếu `fromId` không phải tài khoản khách, để không bao giờ xóa nhầm
 * người dùng thật.
 */
export async function absorbGuestAccount(db: Db, fromId: string, toId: string) {
  await db.transaction(async (tx) => {
    const result = await tx.execute(
      sql`select is_anonymous from "user" where id = ${fromId} for update`,
    );
    if (result.rows[0]?.is_anonymous !== true) {
      throw new Error("Chỉ gộp được tài khoản khách.");
    }
    await mergeLearnerData(tx, fromId, toId);
    await tx.execute(sql`delete from "user" where id = ${fromId}`);
  });
}

/**
 * Chuyển dữ liệu học từ tài khoản khách sang tài khoản đăng nhập.
 *
 * Quy tắc khi cả hai bên đều có dữ liệu cho cùng một đối tượng:
 * - Số liệu cộng dồn được (ngày học, lượt dùng AI): cộng lại.
 * - Còn lại: giữ bản của tài khoản đăng nhập, bỏ bản của khách.
 *
 * Phải chạy trong giao dịch cùng với việc xóa tài khoản khách, để lỗi giữa
 * chừng không làm mất dữ liệu.
 */
export async function mergeLearnerData(tx: Tx, fromId: string, toId: string) {
  if (fromId === toId) return;

  await tx.execute(sql`
    update learner_profile set user_id = ${toId}
    where user_id = ${fromId}
      and not exists (select 1 from learner_profile where user_id = ${toId})`);

  // Thẻ ôn kéo theo nhật ký ôn (srs_review trỏ tới thẻ).
  await tx.execute(sql`
    update srs_card s set user_id = ${toId}
    where s.user_id = ${fromId}
      and not exists (
        select 1 from srs_card t
        where t.user_id = ${toId}
          and (
            (s.vocabulary_id is not null and t.vocabulary_id = s.vocabulary_id)
            or (s.kanji_literal is not null and t.kanji_literal = s.kanji_literal)
            or (s.grammar_point_id is not null and t.grammar_point_id = s.grammar_point_id)
          ))`);

  await tx.execute(sql`
    update mistake s set user_id = ${toId}
    where s.user_id = ${fromId}
      and not exists (
        select 1 from mistake t
        where t.user_id = ${toId} and t.question_id = s.question_id)`);

  await tx.execute(sql`
    update bookmark s set user_id = ${toId}
    where s.user_id = ${fromId}
      and not exists (
        select 1 from bookmark t
        where t.user_id = ${toId}
          and (
            (s.question_id is not null and t.question_id = s.question_id)
            or (s.vocabulary_id is not null and t.vocabulary_id = s.vocabulary_id)
            or (s.kanji_literal is not null and t.kanji_literal = s.kanji_literal)
            or (s.grammar_point_id is not null and t.grammar_point_id = s.grammar_point_id)
          ))`);

  await tx.execute(sql`
    update lesson_progress s set user_id = ${toId}
    where s.user_id = ${fromId}
      and not exists (
        select 1 from lesson_progress t
        where t.user_id = ${toId} and t.lesson_id = s.lesson_id)`);

  await tx.execute(sql`
    insert into study_day (user_id, day, seconds, reviews, answers)
    select ${toId}, day, seconds, reviews, answers
    from study_day where user_id = ${fromId}
    on conflict (user_id, day) do update set
      seconds = study_day.seconds + excluded.seconds,
      reviews = study_day.reviews + excluded.reviews,
      answers = study_day.answers + excluded.answers`);
  await tx.execute(sql`delete from study_day where user_id = ${fromId}`);

  // Mỗi người chỉ được một lượt làm dở cho mỗi đề: giữ lượt của tài khoản.
  await tx.execute(sql`
    update attempt s set user_id = ${toId}
    where s.user_id = ${fromId}
      and not (
        s.status = 'in_progress' and s.exam_id is not null
        and exists (
          select 1 from attempt t
          where t.user_id = ${toId} and t.exam_id = s.exam_id
            and t.status = 'in_progress'))`);

  await tx.execute(sql`
    update ai_conversation set user_id = ${toId} where user_id = ${fromId}`);

  await tx.execute(sql`
    insert into ai_daily_quota (user_id, day, feature, used)
    select ${toId}, day, feature, used
    from ai_daily_quota where user_id = ${fromId}
    on conflict (user_id, day, feature) do update set
      used = ai_daily_quota.used + excluded.used`);
  await tx.execute(sql`delete from ai_daily_quota where user_id = ${fromId}`);

  // Hai bảng này không xóa theo người dùng (set null), nên chuyển để giữ
  // đúng người: chi phí AI theo từng người và người báo lỗi nội dung.
  await tx.execute(sql`
    update ai_usage set user_id = ${toId} where user_id = ${fromId}`);
  // Mỗi người chỉ được một báo lỗi đang mở cho cùng phiên bản và lý do.
  await tx.execute(sql`
    update content_report s set reporter_id = ${toId}
    where s.reporter_id = ${fromId}
      and not (
        s.status = 'open'
        and exists (
          select 1 from content_report t
          where t.reporter_id = ${toId} and t.revision_id = s.revision_id
            and t.reason = s.reason and t.status = 'open'))`);
}
