import type { Metadata } from "next";
import { ComingSoon } from "@/shared/ui/ComingSoon";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Học" };

export default function LearnPage() {
  return (
    <>
      <PageHeader title="Học" description="Từ vựng, kanji và ngữ pháp N5." />
      <ComingSoon
        items={[
          "Thẻ từ vựng ôn theo lịch",
          "Kanji kèm âm Hán Việt và thứ tự nét",
          "Bài ngữ pháp từng bước",
        ]}
      />
    </>
  );
}
