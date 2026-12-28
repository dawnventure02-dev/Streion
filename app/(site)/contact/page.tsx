import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/forms/EnquiryForms";
import { PageIntro } from "@/components/layout/PageIntro";
import { businessDetails } from "@/lib/pdf/gst";
import { SITE } from "@/lib/site";
import { supportEmail } from "@/lib/support";

export const metadata: Metadata = { title: "Contact us", description: "Ask the Streion team about a run, your proof, a medal or a payment." };

export default function ContactPage() {
  const email = supportEmail();
  const business = businessDetails();
  return (
    <PageIntro eyebrow="Help" title="Contact us" intro="Ask about a run, your proof, a medal or a payment. We reply by email.">
      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <ContactForm />
        <aside className="flex flex-col gap-5 self-start rounded-card bg-mist p-6 text-[15px]">
          <div>
            <h2 className="text-h4">Quicker answers</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {[
                ["/faq", "Read the FAQ"],
                ["/dashboard/shipments", "Track a medal"],
                ["/dashboard/proof", "Send or check proof"],
                ["/terms#refunds", "Refund policy"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="font-semibold text-link underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {email ? (
            <p>
              Email{" "}
              <a href={`mailto:${email}`} className="font-semibold break-all text-link underline">
                {email}
              </a>
            </p>
          ) : null}
          {SITE.social.whatsapp ? (
            <a href={SITE.social.whatsapp} target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline">
              Chat on WhatsApp
            </a>
          ) : null}
          {business ? (
            <address className="not-italic">
              <span className="block font-semibold">{business.name}</span>
              {business.address}
            </address>
          ) : null}
        </aside>
      </div>
    </PageIntro>
  );
}
