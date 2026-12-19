import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getActiveAnnouncement } from "@/lib/queries";

/** Public pages: announcement bar + header, page, footer. */
export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const announcement = await getActiveAnnouncement();
  return (
    <>
      <Header announcement={announcement} />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
