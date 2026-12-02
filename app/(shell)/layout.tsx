import { BottomNav, MobileHeader } from "@/shared/shell/MobileNav";
import { Sidebar } from "@/shared/shell/Sidebar";

export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Sidebar />
      <MobileHeader />
      <main className="px-4 pt-6 pb-[calc(var(--bottom-nav-height)+24px)] shell:pt-8 shell:pr-8 shell:pb-12 shell:pl-[calc(var(--sidebar-width)+32px)]">
        <div className="mx-auto max-w-[1040px] space-y-6">{children}</div>
      </main>
      <BottomNav />
    </>
  );
}
