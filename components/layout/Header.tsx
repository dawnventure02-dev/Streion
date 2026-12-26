import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { AccountActions, LoggedOutActions, LoggedOutMobileActions, MobileAccountActions } from "./AccountActions";
import { MAIN_NAV } from "@/lib/site";
import { MobileMenu, NavLinks, NavLinksStatic } from "./NavLinks";

export type Announcement = { text: string; link?: { label: string; href: string } };

/**
 * Announcement bar (pastel, 40 px) + nav bar (white, 76 px).
 * Right side: Log in + Join a run, or My dashboard + avatar once logged in (AccountActions).
 */
export function Header({ announcement }: { announcement?: Announcement | null }) {
  return (
    <header className="relative z-10">
      {announcement ? (
        <div className="bg-pastel px-5 py-2.5 text-center text-[14px] leading-5 font-medium text-ink">
          {announcement.text}
          {announcement.link ? (
            <Link href={announcement.link.href} className="ml-3 font-bold underline underline-offset-2">
              {announcement.link.label}
            </Link>
          ) : null}
        </div>
      ) : null}
      <div className="relative border-b border-line bg-white">
        {/* Design (1440 wide): logo at the content edge, nav 300 px in, actions on the right.
            Between 1024 and 1280 the fixed column doesn't fit, so the nav follows the logo instead. */}
        <div className="mx-auto flex h-[76px] max-w-content items-center justify-between px-5 lg:grid lg:grid-cols-[auto_1fr_auto] lg:gap-10 xl:grid-cols-[300px_1fr_auto] xl:gap-0 xl:px-0">
          <Logo className="justify-self-start" />
          <nav aria-label="Main" className="hidden lg:block">
            {/* usePathname suspends on dynamic routes under Cache Components; keep the bar prerendered. */}
            <Suspense fallback={<NavLinksStatic items={MAIN_NAV} />}>
              <NavLinks items={MAIN_NAV} />
            </Suspense>
          </nav>
          <div className="hidden items-center gap-6 lg:flex">
            <Suspense fallback={<LoggedOutActions />}>
              <AccountActions />
            </Suspense>
          </div>
          <MobileMenu
            items={MAIN_NAV}
            actions={
              <Suspense fallback={<LoggedOutMobileActions />}>
                <MobileAccountActions />
              </Suspense>
            }
          />
        </div>
      </div>
    </header>
  );
}
