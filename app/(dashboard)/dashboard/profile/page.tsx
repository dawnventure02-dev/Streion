import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { Suspense } from "react";
import { AddressForm, DeleteAccountForm, DetailsForm } from "@/components/dashboard/ProfileForms";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Toggle } from "@/components/dashboard/Toggle";
import { Button, buttonClasses } from "@/components/ui/Button";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { checkoutDefaults } from "@/lib/checkout-data";

export const metadata: Metadata = { title: "Profile and data", robots: { index: false } };

export default function ProfilePage() {
  return (
    <>
      <PageTitle title="Profile and data">Your details are used only to run your events and ship your medals. We never sell them.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Profile />
      </Suspense>
    </>
  );
}

async function Profile() {
  const user = await requireUser("/dashboard/profile");
  const db = await getDb();
  const [[profile], defaults] = await Promise.all([db.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id)), checkoutDefaults(user)]);
  return (
    <div className="flex flex-col gap-6">
      <Panel title="Your details">
        <DetailsForm initial={{ fullName: user.fullName, bibName: profile?.bibName ?? "", email: user.email, phone: profile?.phone ?? "" }} />
      </Panel>
      <Panel title="Delivery address" note="Used for your next medal.">
        <AddressForm initial={defaults.values} />
      </Panel>
      <Panel title="Emails and photos">
        <div className="flex flex-col gap-5">
          <Toggle name="reminderEmails" on={profile?.reminderEmails ?? true}>
            Email reminders before deadlines
          </Toggle>
          <Toggle name="galleryConsent" on={profile?.galleryConsent ?? false}>
            Show my photos in the public gallery
          </Toggle>
          <Toggle name="emailOptIn" on={profile?.emailOptIn ?? false}>
            News when a new region opens
          </Toggle>
        </div>
      </Panel>
      <Panel title="Password">
        <Button href="/reset-password" size="sm" variant="outline">
          Change my password
        </Button>
      </Panel>
      <Panel title="Download my data">
        <p className="mb-5 max-w-[620px] text-ink-2">A ZIP file with everything we store about you, including your proof screenshots and photos.</p>
        <a href="/api/account/export" download className={buttonClasses("outline", "sm")}>
          Download my data
        </a>
      </Panel>
      <Panel title="Delete my account">
        <p className="mb-5 max-w-[620px] text-ink-2">
          This removes your profile, addresses, proof, medals on the board, reviews and photos. It can’t be undone. Runs in progress close without a medal or a refund. We keep payment and receipt records, because tax law requires them.
        </p>
        <DeleteAccountForm />
      </Panel>
    </div>
  );
}
