import type { Metadata } from "next";
import { Notice } from "@/components/checkout/Notice";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Account deleted", robots: { index: false } };

export default function AccountDeletedPage() {
  return (
    <div className="px-5 py-20">
      <Notice icon="check" title="Your account is deleted" actions={<Button href="/">Go to the home page</Button>}>
        <p>Your profile, addresses, proof and photos are gone. We keep payment and receipt records only, because tax law requires them.</p>
      </Notice>
    </div>
  );
}
