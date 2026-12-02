import { FuriganaToggle } from "@/shared/japanese/FuriganaToggle";
import { Brand } from "@/shared/shell/Brand";

/** Khuôn "một nhiệm vụ": không menu, chỉ có nội dung ở giữa. */
export default function SingleTaskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-[720px] flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Brand />
          <FuriganaToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[720px] flex-1 px-4 py-6">
        {children}
      </main>
      <footer className="px-4 py-6 text-center text-xs text-muted">
        Trang tự học độc lập, không liên kết với đơn vị tổ chức kỳ thi JLPT.
        Câu hỏi do dự án tự soạn.
      </footer>
    </div>
  );
}
