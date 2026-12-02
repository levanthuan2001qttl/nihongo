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

async function createUser() {
  const id = randomUUID();
  await db.insert(s.user).values({ id, name: "Thử", email: `${id}@test.invalid` });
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
