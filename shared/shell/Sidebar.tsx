import { User } from "lucide-react";
import Link from "next/link";
import { Brand } from "./Brand";
import { LevelSwitcher } from "./LevelSwitcher";
import { NAV_ITEMS } from "./nav-items";
import { NavLink } from "./NavLink";

const ITEM =
  "flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium text-muted hover:bg-sunken aria-[current=page]:bg-primary-light aria-[current=page]:font-bold aria-[current=page]:text-primary";

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-(--sidebar-width) flex-col gap-5 overflow-y-auto border-r border-border bg-surface p-3 shell:flex">
      <Brand />
      <LevelSwitcher />
      <nav aria-label="Menu chính">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <NavLink href={href} className={ITEM}>
                <Icon aria-hidden className="size-5" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto space-y-2">
        <Link href="/thu" className="btn btn-primary w-full">
          Thử 5 câu N5
        </Link>
        <NavLink href="/tai-khoan" className={ITEM}>
          <User aria-hidden className="size-5" />
          Tài khoản
        </NavLink>
      </div>
    </aside>
  );
}
