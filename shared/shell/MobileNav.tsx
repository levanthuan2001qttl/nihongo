import { User } from "lucide-react";
import { Brand } from "./Brand";
import { NAV_ITEMS } from "./nav-items";
import { NavLink } from "./NavLink";

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-4 py-2 shell:hidden">
      <Brand />
      <NavLink
        href="/tai-khoan"
        className="flex size-11 items-center justify-center rounded-xl text-muted aria-[current=page]:bg-primary-light aria-[current=page]:text-primary"
      >
        <User aria-hidden className="size-6" />
        <span className="sr-only">Tài khoản</span>
      </NavLink>
    </header>
  );
}

export function BottomNav() {
  return (
    <nav
      aria-label="Menu chính"
      className="fixed inset-x-0 bottom-0 z-10 h-(--bottom-nav-height) border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] shell:hidden"
    >
      <ul className="grid h-full grid-cols-5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <NavLink
              href={href}
              className="group flex h-full flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted aria-[current=page]:font-bold aria-[current=page]:text-primary"
            >
              <span className="rounded-full px-3 py-0.5 group-aria-[current=page]:bg-primary-light">
                <Icon aria-hidden className="size-5" />
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
