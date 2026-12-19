"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { NavItem } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop nav. Active link: ink text with a pastel-deep bar under it. */
export function NavLinks({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();
  return <NavList items={items} pathname={pathname} />;
}

/** Same links without the active state; the Suspense fallback while the pathname is unknown. */
export function NavLinksStatic({ items }: { items: readonly NavItem[] }) {
  return <NavList items={items} pathname={null} />;
}

function NavList({ items, pathname }: { items: readonly NavItem[]; pathname: string | null }) {
  return (
    <ul className="flex items-center gap-6 xl:gap-8">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative rounded-sm text-[15px] whitespace-nowrap transition-colors",
                active
                  ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-[11px] after:h-1 after:rounded-full after:bg-pastel-deep"
                  : "font-medium text-ink-2 hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Mobile menu: a menu button that opens the same links in a panel under the bar. */
export function MobileMenu({ items }: { items: readonly NavItem[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
        className="grid size-11 place-items-center rounded-full text-ink hover:bg-mist"
      >
        <Icon name={open ? "x" : "menu"} />
      </button>
      {open ? (
        <nav id="mobile-menu" aria-label="Main" className="absolute inset-x-0 top-full z-20 border-b border-line bg-white px-5 pb-5">
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block border-b border-line py-3.5 text-[16px] font-medium text-ink"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-3">
            <Link href="/login" className="inline-flex h-12 flex-1 items-center justify-center rounded-full border-[1.2px] border-line font-semibold">
              Log in
            </Link>
            <Link href="/events" className="inline-flex h-12 flex-1 items-center justify-center rounded-full bg-ink font-semibold text-white">
              Join a run
            </Link>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
