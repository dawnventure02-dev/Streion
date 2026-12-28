import type { Metadata } from "next";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { NotFoundMessage } from "@/components/layout/NotFoundMessage";
import { getActiveAnnouncement } from "@/lib/queries";

export const metadata: Metadata = { title: "Page not found" };

/** Addresses that match no page at all. Inside a section, its own not-found keeps that section's layout. */
export default async function NotFound() {
  return (
    <>
      <Header announcement={await getActiveAnnouncement()} />
      <main className="flex-1">
        <NotFoundMessage />
      </main>
      <Footer />
    </>
  );
}
