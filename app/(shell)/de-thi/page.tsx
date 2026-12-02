import type { Metadata } from "next";
import { ComingSoon } from "@/shared/ui/ComingSoon";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Đề thi" };

export default function TestsPage() {
  return (
    <>
      <PageHeader title="Đề thi" description="Thi thử trọn đề, có tính giờ." />
      <ComingSoon
        items={[
          "Từng phần thi tính giờ riêng",
          "Phần nghe phát một lần",
          "Điểm ước tính theo từng phần, có vạch điểm liệt",
        ]}
      />
    </>
  );
}
