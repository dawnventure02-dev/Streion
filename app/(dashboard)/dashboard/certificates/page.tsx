import type { Metadata } from "next";
import { Empty, PageTitle } from "@/components/dashboard/Shell";

export const metadata: Metadata = { title: "Certificates", robots: { index: false } };

/** Step 10 fills this in. */
export default function CertificatesPage() {
  return (
    <>
      <PageTitle title="Certificates" />
      <Empty title="No certificates yet">Your e-bib and certificate will show here.</Empty>
    </>
  );
}
