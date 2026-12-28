import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import { CookieNotice } from "@/components/layout/CookieNotice";
import { SITE_URL } from "@/lib/site-url";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  weight: "700",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "./" },
  openGraph: { siteName: "Streion", type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  title: {
    default: "Streion: run India, one region at a time",
    template: "%s | Streion",
  },
  description:
    "Virtual runs that celebrate India, one region and one metal medal at a time. Collect all eight Sunrise to Starlight medals.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${bricolage.variable} ${dmSans.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}<CookieNotice enabled={process.env.NEXT_PUBLIC_ANALYTICS === "1"} /></body>
    </html>
  );
}
