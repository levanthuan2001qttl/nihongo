"use client";

import { useEffect } from "react";

/** Nội dung dùng cho các tệp error.tsx khi không tải được dữ liệu. */
export function LoadError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="card space-y-3 p-6 text-center">
      <h2 className="text-xl font-bold">Chưa tải được nội dung</h2>
      <p className="text-muted">Vui lòng thử lại sau ít phút.</p>
      <button type="button" onClick={retry} className="btn btn-primary">
        Thử lại
      </button>
    </section>
  );
}
