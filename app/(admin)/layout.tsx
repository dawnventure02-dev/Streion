import type { Metadata } from "next";
import { Shell } from "@/components/dashboard/Shell";
import type { SideNavItem } from "@/components/dashboard/SideNav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Streion admin" }, robots: { index: false, follow: false } };

const ITEMS: SideNavItem[] = [
  { label: "Overview", href: "/admin", icon: "home" },
  { label: "Proof queue", href: "/admin/proofs", icon: "check" },
  { label: "Registrations", href: "/admin/registrations", icon: "route" },
  { label: "Shipments", href: "/admin/shipments", icon: "truck" },
  { label: "Events", href: "/admin/events", icon: "calendar" },
  { label: "Products and prices", href: "/admin/products", icon: "card" },
  { label: "Promotions", href: "/admin/promotions", icon: "bell" },
  { label: "Reviews and gallery", href: "/admin/moderation", icon: "image" },
  { label: "Users", href: "/admin/users", icon: "users" },
  { label: "Messages", href: "/admin/messages", icon: "mail" },
  { label: "Audit log", href: "/admin/audit", icon: "clock" },
];

/** Reviewers can open the proof queue and moderation; every page checks the role itself. */
export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <Shell items={ITEMS} label="Admin">
      {children}
    </Shell>
  );
}
