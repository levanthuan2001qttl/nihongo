import type { Metadata } from "next";
import { ComingSoon } from "@/shared/ui/ComingSoon";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Luyện tập" };

export default function PracticePage() {
  return (
    <>
      <PageHeader
        title="Luyện tập"
        description="Luyện riêng từng dạng câu của đề thi."
      />
      <ComingSoon
        items={[
          "Bộ câu hỏi theo từng dạng",
          "Câu sắp xếp ★, đọc hiểu và nghe",
          "Sổ tay gom câu làm sai",
        ]}
      />
    </>
  );
}
