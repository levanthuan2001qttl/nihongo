import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { googleConfigured } from "@/modules/identity/auth";
import {
  GoogleSignInButton,
  GuestStartButton,
  SignOutButton,
} from "@/modules/identity/components/AccountActions";
import { getViewer, type Viewer } from "@/modules/identity/session";
import { ProfileForm } from "@/modules/learner/components/ProfileForm";
import { findProfile } from "@/modules/learner/queries";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Tài khoản" };

export default function AccountPage({ searchParams }: PageProps<"/tai-khoan">) {
  return (
    <>
      <PageHeader
        title="Tài khoản"
        description="Đăng nhập để giữ tiến độ và đặt mục tiêu học."
      />
      {/* Đọc cookie phiên nên phải nằm trong Suspense để phần khung vẫn hiện ngay. */}
      <Suspense
        fallback={
          <p role="status" className="card p-6 text-center text-muted">
            Đang tải tài khoản…
          </p>
        }
      >
        <AccountContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AccountContent({
  searchParams,
}: {
  searchParams: PageProps<"/tai-khoan">["searchParams"];
}) {
  // Đọc khi có yêu cầu, để lúc build không cần biến môi trường.
  await connection();
  const [{ loi }, viewer] = await Promise.all([searchParams, getViewer()]);
  const google = googleConfigured();

  return (
    <>
      {loi && (
        <p role="alert" className="card border-danger bg-danger-light p-4 font-semibold">
          Đăng nhập chưa thành công. Bạn thử lại nhé.
        </p>
      )}
      {!viewer ? (
        <SignedOut google={google} />
      ) : (
        <SignedIn viewer={viewer} google={google} />
      )}
    </>
  );
}

function GoogleNotice() {
  return (
    <p className="text-sm text-muted">
      Đăng nhập Google chưa được bật trên máy chủ này.
    </p>
  );
}

function SignedOut({ google }: { google: boolean }) {
  return (
    <section className="card space-y-4 p-6">
      <h2 className="text-xl font-bold">Bạn chưa đăng nhập</h2>
      <p className="text-muted">
        Đăng nhập để tiến độ học theo bạn qua điện thoại và máy tính. Chưa muốn
        đăng nhập? Bạn vẫn dùng được với tư cách khách, và đăng nhập sau cũng
        không mất những gì đã lưu.
      </p>
      <div className="flex flex-wrap items-start gap-3">
        {google ? <GoogleSignInButton /> : <GoogleNotice />}
        <GuestStartButton />
      </div>
    </section>
  );
}

async function SignedIn({ viewer, google }: { viewer: Viewer; google: boolean }) {
  const profile = await findProfile(getDb(), viewer.id);

  return (
    <>
      <section className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-xl font-bold">
            {viewer.isGuest ? "Tài khoản khách" : viewer.name}
          </h2>
          <p className="text-muted">
            {viewer.isGuest ? "Chưa đăng nhập" : viewer.email}
          </p>
        </div>
        {/* Khách không có nút đăng xuất: đăng xuất là mất tài khoản khách vĩnh viễn. */}
        {!viewer.isGuest && <SignOutButton />}
      </section>

      {viewer.isGuest && (
        <section className="card space-y-3 border-primary bg-primary-light p-6">
          <h2 className="text-xl font-bold">Đăng nhập để không mất tiến độ</h2>
          <p>
            Tài khoản khách chỉ gắn với trình duyệt này. Xóa dữ liệu trình duyệt
            là mất. Đăng nhập Google, mọi thứ bạn đã lưu sẽ được chuyển sang
            tài khoản.
          </p>
          {google ? <GoogleSignInButton /> : <GoogleNotice />}
        </section>
      )}

      <ProfileForm profile={profile} />
    </>
  );
}
