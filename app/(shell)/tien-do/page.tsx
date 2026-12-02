import type { Metadata } from "next";
import { ComingSoon } from "@/shared/ui/ComingSoon";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Tiến độ" };

export default function ProgressPage() {
  return (
    <>
      <PageHeader title="Tiến độ" description="Theo dõi việc học của bạn." />
      <ComingSoon
        items={[
          "Chuỗi ngày học",
          "Mức thuộc từ vựng và kanji",
          "Dạng câu bạn hay sai",
        ]}
      />
    </>
  );
}
