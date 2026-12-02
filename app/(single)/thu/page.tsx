import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Quiz } from "@/modules/assessment/components/Quiz";
import { getPracticeQuestions } from "@/modules/assessment/data";
import { TRIAL } from "@/modules/assessment/trial";

export const metadata: Metadata = {
  title: `Làm thử ${TRIAL.questionCount} câu JLPT N5`,
  description: `${TRIAL.questionCount} câu từ vựng và ngữ pháp N5, có furigana và lời giải tiếng Việt. Không cần đăng nhập.`,
};

async function TrialQuiz() {
  // Đọc khi có yêu cầu, để lúc build không cần cơ sở dữ liệu.
  await connection();
  const questions = await getPracticeQuestions(TRIAL.examSlug);

  if (questions.length === 0) {
    return <p className="card p-6 text-center">Bài làm thử chưa được mở.</p>;
  }
  return <Quiz questions={questions} />;
}

export default function TryPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="card p-6 text-center text-muted">
          Đang tải câu hỏi…
        </p>
      }
    >
      <TrialQuiz />
    </Suspense>
  );
}
