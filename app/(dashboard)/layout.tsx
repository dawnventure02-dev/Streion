import { Suspense } from "react";
import { RemindMe } from "@/components/dashboard/RemindMe";
import { Shell } from "@/components/dashboard/Shell";
import type { SideNavItem } from "@/components/dashboard/SideNav";
import { formatDateOnly } from "@/lib/format";
import { istDate } from "@/lib/event-status";
import { getPublicEvents } from "@/lib/queries";

const ITEMS: SideNavItem[] = [
  { label: "Overview", href: "/dashboard", icon: "home" },
  { label: "My runs", href: "/dashboard/runs", icon: "route" },
  { label: "Submit proof", href: "/dashboard/proof", icon: "upload" },
  { label: "Postcards", href: "/dashboard/postcards", icon: "postcard" },
  { label: "Medal shipments", href: "/dashboard/shipments", icon: "truck" },
  { label: "Certificates", href: "/dashboard/certificates", icon: "certificate" },
  { label: "Reviews and photos", href: "/dashboard/share", icon: "star" },
  { label: "History", href: "/dashboard/history", icon: "clock" },
  { label: "Profile and data", href: "/dashboard/profile", icon: "lock" },
  { label: "Help", href: "/faq", icon: "help" },
];

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <Shell
      items={ITEMS}
      label="Dashboard"
      aside={
        <Suspense>
          <NextRegion />
        </Suspense>
      }
    >
      {children}
    </Shell>
  );
}

/** "Eastern Shores opens 10 Jun": the next region to open, with a reminder. */
async function NextRegion() {
  const events = await getPublicEvents();
  const next = events
    .filter((e) => e.type === "region" && !e.isCatchUp && e.status === "upcoming")
    .sort((a, b) => a.opensAt.getTime() - b.opensAt.getTime())[0];
  if (!next) return null;
  return (
    <div className="rounded-card bg-mist p-4">
      <p className="text-[15px] font-bold">
        {next.region?.name} opens {formatDateOnly(istDate(next.opensAt))}
      </p>
      <p className="mt-1 mb-4 text-[14px] leading-5 text-ink-2">“{next.title}”</p>
      <RemindMe slug={next.slug} />
    </div>
  );
}
