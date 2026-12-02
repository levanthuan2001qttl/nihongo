import { ArrowRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getPracticeQuestions } from "@/modules/assessment/data";
import { TRIAL } from "@/modules/assessment/trial";
import { QUESTION_TYPES } from "@/shared/jlpt/question-types";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Hôm nay" };

async function TrialQuestionTypes() {
  await connection();
  // Mất cơ sở dữ liệu thì chỉ ẩn khối này, nút làm bài vẫn còn.
  const questions = await getPracticeQuestions(TRIAL.examSlug).catch(
    (error: unknown) => {
      console.error(error);
      return [];
    },
  );
  const types = [...new Set(questions.map((question) => question.type))];
  if (types.length === 0) return null;

  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">Dạng câu trong bài</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {types.map((type) => (
          <li key={type} className="card p-4">
            <p lang="ja" className="font-bold">
              {QUESTION_TYPES[type].ja}
            </p>
            <p className="text-sm text-muted">{QUESTION_TYPES[type].vi}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function TodayPage() {
  return (
    <>
      <PageHeader
        title="Hôm nay"
        description="Bắt đầu bằng một bài ngắn cấp N5. Không cần tài khoản."
      />

      <section className="card border-primary/30 bg-primary-light p-6">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <Clock aria-hidden className="size-4" />
          Khoảng 3 phút
        </p>
        <h2 className="mt-2 text-2xl font-bold">
          Làm thử {TRIAL.questionCount} câu N5
        </h2>
        <p className="mt-1 text-muted">
          Chọn đáp án và xem lời giải tiếng Việt ngay sau mỗi câu.
        </p>
        <Link href="/thu" className="btn btn-primary mt-4">
          Bắt đầu
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </section>

      <Suspense>
        <TrialQuestionTypes />
      </Suspense>
    </>
  );
}
