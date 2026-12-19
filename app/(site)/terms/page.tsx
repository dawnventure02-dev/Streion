import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { TERMS_VERSION } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms",
  description: "The terms for taking part in Streion virtual runs, including our no returns, no refunds policy.",
};

/*
 * DRAFT for lawyer review (docs/SPEC.md, "Before going live"). Business name, address and GSTIN are
 * added before launch. Keep the "No returns, no refunds" block at #refunds: the footer links to it.
 */
export default function TermsPage() {
  return (
    <div className="bg-[linear-gradient(180deg,#D7EAFB_0px,#F6F9FC_360px)]">
      <article className="mx-auto max-w-[760px] px-5 pt-14 pb-24">
        <p className="text-[15px] font-semibold text-ink-2">Policies</p>
        <h1 className="mt-3 font-heading text-[40px] leading-[46px] font-bold tracking-[-1.2px] md:text-h1">Terms of use</h1>
        <p className="mt-4 text-ink-2">
          Version {TERMS_VERSION}. These terms are a draft under legal review and will be final before registrations open.
        </p>

        <nav aria-label="On this page" className="mt-8 rounded-card border border-line bg-white p-6">
          <p className="text-[13px] font-semibold text-ink-2">On this page</p>
          <ol className="mt-3 grid gap-x-8 gap-y-1.5 text-[15px] sm:grid-cols-2">
            {SECTIONS.map(([id, title], i) => (
              <li key={id}>
                <a href={`#${id}`} className="rounded-sm text-link hover:underline">
                  {i + 1}. {title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <Section id="who" title="Who we are">
          <p>
            Streion runs virtual events: you register for a run, complete the distance wherever you are, send proof, and
            we send you a medal. Our registered business name, address and GSTIN are listed here and in the footer
            before launch.
          </p>
        </Section>

        <Section id="taking-part" title="Taking part">
          <p>
            You must be 18 or older to create an account. Younger runners take part through a team or school run
            organised by an adult. You are responsible for your own health and safety: choose a distance and a route
            that suit you, and follow local rules on roads and in parks.
          </p>
        </Section>

        <Section id="registering" title="Registering and paying">
          <p>
            Each registration is for one event, one distance and one runner. Prices are shown in the Register section of
            the event page and at checkout, and include GST. Payments are handled by Razorpay; we never see or store your
            card details. Your registration is confirmed only when the payment is captured.
          </p>
        </Section>

        <section id="refunds" aria-labelledby="refunds-title" className="mt-12 scroll-mt-6 rounded-panel border-2 border-peach bg-peach-light p-7">
          <h2 id="refunds-title" className="flex items-center gap-3 font-heading text-[26px] leading-8">
            <Icon name="shield" size={26} />
            No returns, no refunds
          </h2>
          <div className="mt-4 flex flex-col gap-3 text-ink">
            <p>
              <strong>All registrations are final.</strong> Once a registration is confirmed we do not offer returns or
              refunds, including when a run is not completed or proof is not sent before the deadline.
            </p>
            <p>There are two exceptions:</p>
            <ul className="list-disc pl-6">
              <li>
                <strong>Failed or duplicate payments.</strong> If money left your account but the payment failed, it is
                returned automatically. If you were charged twice for the same registration, we return the extra
                payment.
              </li>
              <li>
                <strong>Damaged medals.</strong> If your medal arrives damaged, report it from your dashboard within 48
                hours of delivery, with a photo, and we send a replacement.
              </li>
            </ul>
          </div>
        </section>

        <Section id="proof" title="Proof and review">
          <p>
            Send proof before your deadline: a shared activity link from an accepted app (Strava preferred) or a clear
            screenshot showing the distance, the date and your name. Several activities can add up to your distance. We
            review every proof by hand and may ask for a clearer photo or reject proof that does not meet these rules,
            telling you why. If no approved proof covers your distance by the deadline, the registration expires.
          </p>
        </Section>

        <Section id="shipping" title="Medals and shipping">
          <p>
            After your proof is approved we ship your medal free to an address in India and email you the tracking link.
            Medals are shown as concept artwork until production; the final piece may differ slightly. See the{" "}
            <Link href="/shipping-policy" className="text-link underline">
              shipping policy
            </Link>{" "}
            for timings.
          </p>
        </Section>

        <Section id="content" title="Your reviews and photos">
          <p>
            Only verified finishers can write reviews. Photos you share appear in the gallery only if you tick the
            consent box and we approve them. You can ask us to remove your review or photo at any time.
          </p>
        </Section>

        <Section id="privacy" title="Your data">
          <p>
            How we collect and use your data is explained in the{" "}
            <Link href="/privacy" className="text-link underline">
              privacy policy
            </Link>
            . You can download your data or delete your account from your profile.
          </p>
        </Section>

        <Section id="changes" title="Changes and contact">
          <p>
            If we change these terms, the new version applies to registrations made after it is published; the version
            you accepted is saved with each registration. Questions?{" "}
            <Link href="/contact" className="text-link underline">
              Contact us
            </Link>
            .
          </p>
        </Section>
      </article>
    </div>
  );
}

const SECTIONS: [string, string][] = [
  ["who", "Who we are"],
  ["taking-part", "Taking part"],
  ["registering", "Registering and paying"],
  ["refunds", "No returns, no refunds"],
  ["proof", "Proof and review"],
  ["shipping", "Medals and shipping"],
  ["content", "Your reviews and photos"],
  ["privacy", "Your data"],
  ["changes", "Changes and contact"],
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-12 scroll-mt-6">
      <h2 id={`${id}-title`} className="font-heading text-[26px] leading-8">
        {title}
      </h2>
      <div className="mt-3 flex flex-col gap-3 text-[17px] leading-7 text-ink-2">{children}</div>
    </section>
  );
}
