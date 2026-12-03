import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db/client";
import { MIGRATIONS_FOLDER } from "@/db/migrations-folder";
import * as s from "@/db/schema";
import n5Try from "@/db/seed/data/n5-try.json";
import sources from "@/db/seed/data/sources.json";
import { seedExam, seedSources } from "@/db/seed/seed";
import { findPracticeQuestions } from "@/modules/assessment/queries";
import { createAuth } from "@/modules/identity/auth";
import {
  absorbGuestAccount,
  MERGED_TABLES,
  NOT_MERGED_TABLES,
} from "@/modules/learner/merge";
import { findProfile, saveProfile } from "@/modules/learner/queries";

if (existsSync(".env")) process.loadEnvFile(".env");

// Chạy trên cơ sở dữ liệu riêng, tạo mới mỗi lần, không đụng dữ liệu thật.
const TEST_DB = "jlpt_test";
const adminUrl = new URL(process.env.DATABASE_URL ?? "postgres://invalid");
const testUrl = new URL(adminUrl);
testUrl.pathname = `/${TEST_DB}`;

let db: Db;

async function asAdmin(statement: string) {
  const client = new Client({ connectionString: adminUrl.href });
  await client.connect();
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
}

beforeAll(async () => {
  await asAdmin(`drop database if exists ${TEST_DB} with (force)`);
  await asAdmin(`create database ${TEST_DB}`);
  db = createDb(testUrl.href);
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  await seedSources(db, sources);
  await seedExam(db, n5Try);
});

afterAll(async () => {
  await db?.$client.end();
  await asAdmin(`drop database if exists ${TEST_DB} with (force)`);
});

/** Câu lệnh phải bị cơ sở dữ liệu từ chối bởi đúng ràng buộc. */
async function expectViolation(query: PromiseLike<unknown>, pattern: RegExp) {
  const error = await Promise.resolve(query).then(
    () => null,
    (reason: Error & { cause?: Error }) => reason,
  );
  expect(error, "câu lệnh đáng lẽ phải lỗi").not.toBeNull();
  expect(String(error!.cause?.message ?? error!.message)).toMatch(pattern);
}

const count = async (table: string) => {
  const result = await db.execute(
    sql`select count(*)::int as n from ${sql.identifier(table)}`,
  );
  return result.rows[0].n as number;
};

async function createUser(isAnonymous = false) {
  const id = randomUUID();
  await db
    .insert(s.user)
    .values({ id, name: "Thử", email: `${id}@test.invalid`, isAnonymous });
  return id;
}

describe("dữ liệu gốc", () => {
  it("đọc ra đúng 5 câu theo thứ tự", async () => {
    const questions = await findPracticeQuestions(db, "n5-try");
    expect(questions.map((q) => q.id)).toEqual(
      n5Try.sections[0].questions.map((q) => q.key),
    );
    expect(questions[0]).toMatchObject({ answer: 0, type: "kanji_reading" });
  });

  it("nạp lại không tạo dữ liệu trùng", async () => {
    await seedSources(db, sources);
    await seedExam(db, n5Try);
    expect(await count("question")).toBe(5);
    expect(await count("question_revision")).toBe(5);
    expect(await count("exam_item")).toBe(5);
    expect(await count("content_source")).toBe(sources.length);
  });

  it("nội dung đổi thì thêm phiên bản mới và giữ phiên bản cũ", async () => {
    const changed = structuredClone(n5Try);
    changed.sections[0].questions[0].explanation.tip = "Mẹo đã sửa.";
    await seedExam(db, changed);

    expect(await count("question_revision")).toBe(6);
    const [first] = await findPracticeQuestions(db, "n5-try");
    expect(first.explanation.tip).toBe("Mẹo đã sửa.");
  });

  it("không ghi đè bản do người biên tập sửa", async () => {
    const [target] = await db
      .select()
      .from(s.question)
      .where(eq(s.question.externalKey, "n5-try-2"));
    const [current] = await db
      .select()
      .from(s.questionRevision)
      .where(eq(s.questionRevision.id, target.publishedRevisionId!));
    const editor = await createUser();
    const [edited] = await db
      .insert(s.questionRevision)
      .values({ ...current, id: randomUUID(), version: 2, createdBy: editor, contentHash: "bien-tap" })
      .returning();
    await db
      .update(s.question)
      .set({ publishedRevisionId: edited.id })
      .where(eq(s.question.id, target.id));

    await seedExam(db, n5Try);

    const [after] = await db
      .select()
      .from(s.question)
      .where(eq(s.question.id, target.id));
    expect(after.publishedRevisionId).toBe(edited.id);
  });

  it("câu bị lưu trữ không còn hiện", async () => {
    await db
      .update(s.question)
      .set({ status: "archived" })
      .where(eq(s.question.externalKey, "n5-try-5"));
    expect(await findPracticeQuestions(db, "n5-try")).toHaveLength(4);
  });
});

describe("ràng buộc dữ liệu", () => {
  const firstRevision = async () =>
    (await db.select().from(s.questionRevision).limit(1))[0];

  it("không cho sửa hoặc xóa phiên bản câu hỏi", async () => {
    const revision = await firstRevision();
    await expectViolation(
      db.update(s.questionRevision).set({ stem: "x" }).where(eq(s.questionRevision.id, revision.id)),
      /khong duoc sua/,
    );
    await expectViolation(
      db.delete(s.questionRevision).where(eq(s.questionRevision.id, revision.id)),
      /khong duoc sua/,
    );
  });

  it.each([
    ["đáp án ngoài phạm vi", { answerIndex: 4 }],
    ["quá ít lựa chọn", { choices: ["a", "b"] }],
    ["lựa chọn không phải mảng", { choices: "abc" as unknown as string[] }],
  ])("chặn %s", async (_, change) => {
    const revision = await firstRevision();
    await expectViolation(
      db.insert(s.questionRevision).values({ ...revision, id: randomUUID(), version: 99, ...change }),
      /question_revision_choices_chk/,
    );
  });

  it("không cho xuất bản câu chưa có phiên bản", async () => {
    const [source] = await db.select().from(s.contentSource).limit(1);
    await expectViolation(
      db.insert(s.question).values({
        externalKey: "rong", level: "N5", section: "bunpou", type: "grammar_form",
        status: "published", sourceId: source.id,
      }),
      /question_published_has_revision_chk/,
    );
  });

  it("không cho xuất bản phiên bản của câu khác", async () => {
    const [a, b] = await db.select().from(s.question).orderBy(s.question.externalKey).limit(2);
    await expectViolation(
      db.update(s.question).set({ publishedRevisionId: b.publishedRevisionId }).where(eq(s.question.id, a.id)),
      /question_published_revision_fk/,
    );
  });

  it("thẻ ôn phải trỏ đúng một đối tượng", async () => {
    const userId = await createUser();
    await expectViolation(
      db.insert(s.srsCard).values({ userId }),
      /srs_card_one_item_chk/,
    );
  });

  it("không xóa được nguồn khi còn dữ liệu", async () => {
    await expectViolation(
      db.delete(s.contentSource).where(eq(s.contentSource.code, "original")),
      /violates (RESTRICT setting of )?foreign key constraint/,
    );
  });

  it("xóa người học thì xóa luôn dữ liệu học của họ", async () => {
    const userId = await createUser();
    await db.insert(s.learnerProfile).values({ userId });
    await db.insert(s.studyDay).values({ userId, day: "2026-12-01" });
    await db.delete(s.user).where(eq(s.user.id, userId));
    expect(await count("learner_profile")).toBe(0);
    expect(await count("study_day")).toBe(0);
  });
});

describe("đăng nhập", () => {
  it("tạo được tài khoản khách trên lược đồ này", async () => {
    process.env.BETTER_AUTH_URL ??= "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET ??= "x".repeat(32);
    const result = await createAuth(db).api.signInAnonymous();

    const [user] = await db.select().from(s.user).where(eq(s.user.id, result!.user.id));
    expect(user).toMatchObject({ isAnonymous: true, role: "learner" });
  });
});

describe("hồ sơ học", () => {
  it("chưa lưu thì trả mặc định, lưu rồi sửa được và giữ một dòng", async () => {
    const userId = await createUser();
    expect(await findProfile(db, userId)).toEqual({
      targetLevel: "N5",
      examDate: null,
      dailyMinutes: 20,
    });

    await saveProfile(db, userId, { targetLevel: "N3", examDate: "2027-07-04", dailyMinutes: 45 });
    await saveProfile(db, userId, { targetLevel: "N2", examDate: null, dailyMinutes: 60 });

    expect(await findProfile(db, userId)).toEqual({
      targetLevel: "N2",
      examDate: null,
      dailyMinutes: 60,
    });
    const rows = await db.select().from(s.learnerProfile).where(eq(s.learnerProfile.userId, userId));
    expect(rows).toHaveLength(1);
    expect(rows[0].updatedAt.getTime()).toBeGreaterThanOrEqual(rows[0].createdAt.getTime());
  });

  it("cơ sở dữ liệu từ chối số phút ngoài giới hạn", async () => {
    const userId = await createUser();
    await expectViolation(
      saveProfile(db, userId, { targetLevel: "N5", examDate: null, dailyMinutes: 4 }),
      /learner_daily_minutes_chk/,
    );
  });
});

describe("gộp tài khoản khách vào tài khoản đăng nhập", () => {
  const userExists = async (id: string) =>
    (await db.select().from(s.user).where(eq(s.user.id, id))).length === 1;

  const questionOf = async (key: string) => {
    const [row] = await db.select().from(s.question).where(eq(s.question.externalKey, key));
    return row;
  };

  const newVocabulary = async () => {
    const [source] = await db.select().from(s.contentSource).limit(1);
    const [row] = await db
      .insert(s.vocabulary)
      .values({ sourceId: source.id, externalId: randomUUID(), headword: "水", reading: "みず" })
      .returning();
    return row.id;
  };

  const newLesson = async () => {
    const [source] = await db.select().from(s.contentSource).limit(1);
    const [row] = await db
      .insert(s.lesson)
      .values({
        slug: randomUUID(),
        level: "N5",
        category: "grammar",
        title: "Bài thử",
        body: [],
        sourceId: source.id,
      })
      .returning();
    return row.id;
  };

  const newReview = (cardId: string) => ({
    id: randomUUID(),
    cardId,
    rating: 3,
    state: 1,
    due: new Date(),
    stability: 1,
    difficulty: 5,
    scheduledDays: 1,
    learningSteps: 0,
    reviewedAt: new Date(),
  });

  it("chuyển hồ sơ khi tài khoản chưa có, rồi xóa tài khoản khách", async () => {
    const guest = await createUser(true);
    const real = await createUser();
    await saveProfile(db, guest, { targetLevel: "N3", examDate: "2027-07-04", dailyMinutes: 45 });

    await absorbGuestAccount(db, guest, real);

    expect(await findProfile(db, real)).toEqual({
      targetLevel: "N3",
      examDate: "2027-07-04",
      dailyMinutes: 45,
    });
    expect(await userExists(guest)).toBe(false);
    expect(await userExists(real)).toBe(true);
  });

  it("tài khoản đã có hồ sơ thì giữ hồ sơ của tài khoản", async () => {
    const guest = await createUser(true);
    const real = await createUser();
    await saveProfile(db, guest, { targetLevel: "N3", examDate: null, dailyMinutes: 45 });
    await saveProfile(db, real, { targetLevel: "N1", examDate: null, dailyMinutes: 90 });

    await absorbGuestAccount(db, guest, real);

    expect(await findProfile(db, real)).toMatchObject({ targetLevel: "N1", dailyMinutes: 90 });
  });

  it("thẻ ôn: chuyển thẻ mới, bỏ thẻ trùng, nhật ký ôn đi theo thẻ", async () => {
    const guest = await createUser(true);
    const real = await createUser();
    const [shared, onlyGuest] = [await newVocabulary(), await newVocabulary()];

    const [guestShared] = await db
      .insert(s.srsCard)
      .values({ userId: guest, vocabularyId: shared, reps: 1 })
      .returning();
    const [guestOnly] = await db
      .insert(s.srsCard)
      .values({ userId: guest, vocabularyId: onlyGuest, reps: 2 })
      .returning();
    await db.insert(s.srsCard).values({ userId: real, vocabularyId: shared, reps: 9 });
    await db.insert(s.srsReview).values([newReview(guestShared.id), newReview(guestOnly.id)]);

    await absorbGuestAccount(db, guest, real);

    const cards = await db.select().from(s.srsCard).where(eq(s.srsCard.userId, real));
    expect(cards.map((c) => [c.vocabularyId, c.reps]).sort()).toEqual(
      [[shared, 9], [onlyGuest, 2]].sort(),
    );
    const reviews = await db.select().from(s.srsReview).where(eq(s.srsReview.cardId, guestOnly.id));
    expect(reviews).toHaveLength(1);
  });

  it("sổ câu sai, dấu trang, tiến độ bài học: không trùng thì chuyển, trùng thì giữ của tài khoản", async () => {
    const guest = await createUser(true);
    const real = await createUser();
    const [q1, q2] = [await questionOf("n5-try-1"), await questionOf("n5-try-2")];
    const vocab = await newVocabulary();
    const [lessonA, lessonB] = [await newLesson(), await newLesson()];

    await db.insert(s.mistake).values([
      { userId: guest, questionId: q1.id, wrongCount: 1 },
      { userId: guest, questionId: q2.id, wrongCount: 3 },
      { userId: real, questionId: q1.id, wrongCount: 7 },
    ]);
    await db.insert(s.bookmark).values([
      { userId: guest, questionId: q1.id },
      { userId: guest, vocabularyId: vocab },
      { userId: real, questionId: q1.id, note: "của tôi" },
    ]);
    await db.insert(s.lessonProgress).values([
      { userId: guest, lessonId: lessonA, status: "completed" },
      { userId: guest, lessonId: lessonB, status: "started" },
      { userId: real, lessonId: lessonA, status: "started" },
    ]);

    await absorbGuestAccount(db, guest, real);

    const mistakes = await db.select().from(s.mistake).where(eq(s.mistake.userId, real));
    expect(mistakes.map((m) => [m.questionId, m.wrongCount]).sort()).toEqual(
      [[q1.id, 7], [q2.id, 3]].sort(),
    );
    const bookmarks = await db.select().from(s.bookmark).where(eq(s.bookmark.userId, real));
    expect(bookmarks).toHaveLength(2);
    expect(bookmarks.find((b) => b.questionId === q1.id)?.note).toBe("của tôi");
    const progress = await db.select().from(s.lessonProgress).where(eq(s.lessonProgress.userId, real));
    expect(progress.find((p) => p.lessonId === lessonA)?.status).toBe("started");
    expect(progress).toHaveLength(2);
  });

  it("ngày học và hạn mức AI được cộng dồn", async () => {
    const guest = await createUser(true);
    const real = await createUser();
    await db.insert(s.studyDay).values([
      { userId: guest, day: "2026-12-01", seconds: 60, reviews: 2, answers: 5 },
      { userId: guest, day: "2026-12-02", seconds: 30, reviews: 1, answers: 1 },
      { userId: real, day: "2026-12-01", seconds: 100, reviews: 10, answers: 20 },
    ]);
    await db.insert(s.aiDailyQuota).values([
      { userId: guest, day: "2026-12-01", feature: "chat", used: 2 },
      { userId: real, day: "2026-12-01", feature: "chat", used: 3 },
    ]);

    await absorbGuestAccount(db, guest, real);

    const days = await db.select().from(s.studyDay).where(eq(s.studyDay.userId, real));
    expect(days.find((d) => d.day === "2026-12-01")).toMatchObject({ seconds: 160, reviews: 12, answers: 25 });
    expect(days.find((d) => d.day === "2026-12-02")).toMatchObject({ seconds: 30 });
    const [quota] = await db.select().from(s.aiDailyQuota).where(eq(s.aiDailyQuota.userId, real));
    expect(quota.used).toBe(5);
  });

  it("lượt làm dở của cùng một đề: giữ lượt của tài khoản, còn lại chuyển hết", async () => {
    const guest = await createUser(true);
    const real = await createUser();
    const [theExam] = await db.select().from(s.exam).where(eq(s.exam.slug, "n5-try"));
    const base = { level: "N5", mode: "exam" } as const;

    await db.insert(s.attempt).values([
      { ...base, userId: guest, examId: theExam.id, status: "in_progress" },
      { ...base, userId: guest, examId: theExam.id, status: "submitted" },
      { ...base, userId: guest, examId: null, mode: "learn", status: "in_progress" },
      { ...base, userId: real, examId: theExam.id, status: "in_progress" },
    ]);

    await absorbGuestAccount(db, guest, real);

    const attempts = await db.select().from(s.attempt).where(eq(s.attempt.userId, real));
    expect(attempts).toHaveLength(3);
    expect(attempts.filter((a) => a.status === "in_progress" && a.examId === theExam.id)).toHaveLength(1);
  });

  it("chi phí AI và báo lỗi nội dung đi theo người, kể cả khi đã có báo lỗi trùng", async () => {
    const guest = await createUser(true);
    const real = await createUser();
    const q1 = await questionOf("n5-try-1");
    const q2 = await questionOf("n5-try-2");
    await db.insert(s.aiUsage).values({ userId: guest, feature: "chat", model: "thử", costMicroUsd: 5 });
    await db.insert(s.contentReport).values([
      { reporterId: guest, questionId: q1.id, revisionId: q1.publishedRevisionId!, reason: "typo" },
      { reporterId: guest, questionId: q2.id, revisionId: q2.publishedRevisionId!, reason: "typo" },
      { reporterId: real, questionId: q1.id, revisionId: q1.publishedRevisionId!, reason: "typo" },
    ]);

    await absorbGuestAccount(db, guest, real);

    const usage = await db.select().from(s.aiUsage).where(eq(s.aiUsage.userId, real));
    expect(usage).toHaveLength(1);
    const reports = await db.select().from(s.contentReport).where(eq(s.contentReport.reporterId, real));
    expect(reports).toHaveLength(2);
  });

  it("lỗi giữa chừng thì hoàn tác hết, dữ liệu khách còn nguyên", async () => {
    const guest = await createUser(true);
    await saveProfile(db, guest, { targetLevel: "N3", examDate: null, dailyMinutes: 45 });
    await db.insert(s.studyDay).values({ userId: guest, day: "2026-12-01", seconds: 60 });

    // Tài khoản đích không tồn tại nên khóa ngoại từ chối ngay câu lệnh đầu tiên.
    await expect(absorbGuestAccount(db, guest, "khong-ton-tai")).rejects.toThrow();

    expect(await userExists(guest)).toBe(true);
    expect(await findProfile(db, guest)).toMatchObject({ targetLevel: "N3" });
    const days = await db.select().from(s.studyDay).where(eq(s.studyDay.userId, guest));
    expect(days).toHaveLength(1);
  });

  it("không bao giờ xóa người dùng thật", async () => {
    const notGuest = await createUser();
    const real = await createUser();

    await expect(absorbGuestAccount(db, notGuest, real)).rejects.toThrow(/tài khoản khách/);

    expect(await userExists(notGuest)).toBe(true);
  });

  it("hook của Better Auth gộp khi liên kết, bỏ qua khi cùng người hoặc đích là khách", async () => {
    process.env.BETTER_AUTH_URL ??= "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET ??= "x".repeat(32);
    const plugin = createAuth(db).options.plugins?.find((p) => p.id === "anonymous");
    const onLinkAccount = (
      plugin as unknown as {
        options: {
          onLinkAccount: (data: {
            anonymousUser: { user: { id: string } };
            newUser: { user: { id: string; isAnonymous?: boolean } };
          }) => Promise<void>;
        };
      }
    ).options.onLinkAccount;

    const guest = await createUser(true);
    const real = await createUser();
    await saveProfile(db, guest, { targetLevel: "N4", examDate: null, dailyMinutes: 30 });

    await onLinkAccount({ anonymousUser: { user: { id: guest } }, newUser: { user: { id: guest } } });
    expect(await userExists(guest)).toBe(true);

    const otherGuest = await createUser(true);
    await onLinkAccount({
      anonymousUser: { user: { id: guest } },
      newUser: { user: { id: otherGuest, isAnonymous: true } },
    });
    expect(await userExists(guest)).toBe(true);

    await onLinkAccount({ anonymousUser: { user: { id: guest } }, newUser: { user: { id: real } } });
    expect(await userExists(guest)).toBe(false);
    expect(await findProfile(db, real)).toMatchObject({ targetLevel: "N4" });
  });

  it("mọi bảng có khóa ngoại tới người dùng đều được khai báo gộp hoặc bỏ qua có lý do", async () => {
    const result = await db.execute(sql`
      select distinct conrelid::regclass::text as table_name
      from pg_constraint
      where contype = 'f' and confrelid = 'public."user"'::regclass`);
    const actual = result.rows.map((row) => row.table_name as string).sort();
    const declared = [...MERGED_TABLES, ...Object.keys(NOT_MERGED_TABLES)].sort();

    // Thêm bảng dữ liệu học mới thì phải quyết định: gộp (sửa mergeLearnerData
    // và MERGED_TABLES) hay bỏ qua (ghi lý do ở NOT_MERGED_TABLES).
    expect(actual).toEqual(declared);
    expect(MERGED_TABLES.filter((t) => t in NOT_MERGED_TABLES)).toEqual([]);
  });
});
