"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { authClient } from "../client";

const RETURN_TO = "/tai-khoan";

/** Chạy một thao tác đăng nhập; lỗi thì báo bằng chữ, không bắt người dùng đoán. */
function useAuthAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(task: () => Promise<{ error: unknown } | null | void>) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await task();
        if (result && result.error) {
          setError("Chưa thực hiện được, vui lòng thử lại.");
        }
      } catch {
        setError("Không kết nối được máy chủ, vui lòng thử lại.");
      }
    });
  }
  return { pending, error, run };
}

function ErrorLine({ error }: { error: string | null }) {
  return (
    <p role="alert" className="text-sm font-semibold text-danger empty:hidden">
      {error}
    </p>
  );
}

export function GoogleSignInButton({
  className = "btn btn-primary",
}: {
  className?: string;
}) {
  const { pending, error, run } = useAuthAction();
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pending}
        className={className}
        onClick={() =>
          run(() =>
            authClient.signIn.social({
              provider: "google",
              callbackURL: RETURN_TO,
              errorCallbackURL: `${RETURN_TO}?loi=dang-nhap`,
            }),
          )
        }
      >
        {pending ? "Đang chuyển sang Google…" : "Đăng nhập bằng Google"}
      </button>
      <ErrorLine error={error} />
    </div>
  );
}

export function GuestStartButton() {
  const router = useRouter();
  const { pending, error, run } = useAuthAction();
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pending}
        className="btn btn-secondary"
        onClick={() =>
          run(async () => {
            const result = await authClient.signIn.anonymous();
            if (!result.error) router.refresh();
            return result;
          })
        }
      >
        {pending ? "Đang tạo…" : "Tiếp tục với tư cách khách"}
      </button>
      <ErrorLine error={error} />
    </div>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const { pending, error, run } = useAuthAction();
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pending}
        className="btn btn-secondary"
        onClick={() =>
          run(async () => {
            const result = await authClient.signOut();
            if (!result.error) router.refresh();
            return result;
          })
        }
      >
        {pending ? "Đang đăng xuất…" : "Đăng xuất"}
      </button>
      <ErrorLine error={error} />
    </div>
  );
}
