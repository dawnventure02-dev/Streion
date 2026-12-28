"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { cn } from "@/lib/cn";

export type SideNavItem = { label: string; href: string; icon: IconName };

/** Sidebar links (designs 10 and admin). On phones and tablets they become a row that scrolls sideways. */
export function SideNav({ items, label }: { items: readonly SideNavItem[]; label: string }) {
  return <SideNavList items={items} label={label} pathname={usePathname()} />;
}

export function SideNavList({ items, label, pathname }: { items: readonly SideNavItem[]; label: string; pathname: string | null }) {
  // The first item is the section's own home: active only on its exact address.
  const isActive = (href: string, i: number) => pathname !== null && (pathname === href || (i > 0 && pathname.startsWith(`${href}/`)));
  return (
    <nav aria-label={label}>
      <ul className="flex gap-1 lg:flex-col lg:gap-1.5">
        {items.map((item, i) => {
          const active = isActive(item.href, i);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-[46px] items-center gap-3 rounded-input px-4 text-[15px] whitespace-nowrap lg:gap-4 lg:px-5",
                  active ? "bg-pastel font-semibold text-ink" : "font-medium text-ink-2 hover:bg-mist hover:text-ink",
                )}
              >
                <Icon name={item.icon} size={19} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
