import type { Metadata } from "next";
import { ComingSoon } from "@/shared/ui/ComingSoon";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Tài khoản" };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Tài khoản" description="Mục tiêu và cài đặt." />
      <ComingSoon
        items={[
          "Đăng nhập Google hoặc dùng tài khoản khách",
          "Đặt cấp độ mục tiêu và ngày thi",
          "Đồng bộ tiến độ giữa các thiết bị",
        ]}
      />
    </>
  );
}
