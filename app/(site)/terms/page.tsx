import type { Metadata } from "next";
import { PolicyLink, PolicyPage, type PolicySection } from "@/components/legal/PolicyPage";
import { Icon } from "@/components/ui/Icon";
import { businessDetails } from "@/lib/pdf/gst";
import { supportEmail } from "@/lib/support";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "The terms for taking part in Streion virtual runs, including our no returns, no refunds policy.",
};

/*
 * Text from design 12. DRAFT for lawyer review (docs/SPEC.md, "Before going live"). The business name,
 * address and GSTIN come from the BUSINESS_* settings. Keep the refunds block at #refunds: other pages link to it.
 */
export default function TermsPage() {
  const business = businessDetails();
  const email = supportEmail();
  const sections: PolicySection[] = [
    {
      id: "about",
      title: "About these terms",
      body: (
        <p>
          These terms apply to every Streion event, purchase and account. {business ? `Streion is operated by ${business.name}, ${business.address}, GSTIN ${business.gstin}.` : "The registered business name, address and GSTIN will be listed here before registrations open."} By registering you agree to them.
        </p>
      ),
    },
    {
      id: "events",
      title: "Virtual events",
      body: <p>Streion events are virtual. You complete the distance on your own, anywhere and at any time inside the event’s run window, and submit proof online. There is no venue, start line or timing chip.</p>,
    },
    {
      id: "health",
      title: "Your health and safety",
      body: (
        <>
          <p>Take part only if you are fit for the activity you choose. Check with a doctor if you are unsure. You take part at your own risk; follow traffic rules and local laws while you run, walk or cycle.</p>
          <p>You must be 18 or older to have an account. Younger runners take part through a family, team or school run organised by an adult.</p>
        </>
      ),
    },
    {
      id: "payment",
      title: "Registration and payment",
      body: <p>Prices are in Indian rupees and include GST. Payment is taken by our payment partner, Razorpay; we never see or store your card details. A registration is confirmed only when you receive a confirmation email.</p>,
    },
    { id: "refunds", title: "No returns, no refunds", plain: true, body: <Refunds /> },
    {
      id: "proof",
      title: "Proof of activity",
      body: <p>Submit a public activity link (Strava preferred) or a clear screenshot from a fitness app that shows the distance, a date inside the run window and your name. Proof must be your own. Edited, borrowed or AI-made proof is rejected, and the registration is cancelled without a refund. Proof sent after the deadline may not be accepted.</p>,
    },
    {
      id: "shipping",
      title: "Medals and shipping",
      body: (
        <p>
          Medals ship free to addresses in India after your proof is verified. Check your address and phone number: re-shipping after a wrong address or a refused delivery is charged to you. Medal pictures on the site show the design; the made medal may differ slightly in colour or finish. See the <PolicyLink href="/shipping-policy">shipping policy</PolicyLink>.
        </p>
      ),
    },
    {
      id: "data",
      title: "Your data",
      body: (
        <p>
          We collect your name, contact details, address and proof to run events and ship medals. We do not sell your data. You can download or delete your data from your dashboard at any time. See the <PolicyLink href="/privacy">privacy policy</PolicyLink>.
        </p>
      ),
    },
    {
      id: "content",
      title: "Designs and content",
      body: (
        <>
          <p>Medal designs, artwork, postcards and site content belong to Streion. Do not copy, sell or reuse them without written permission.</p>
          <p>Reviews and photos you share stay yours. You let us show them on this site, and you can take them down from your dashboard whenever you like.</p>
        </>
      ),
    },
    { id: "liability", title: "Liability", body: <p>As far as the law allows, our total liability for any claim is limited to the amount you paid for that registration.</p> },
    {
      id: "changes",
      title: "Changes and contact",
      body: (
        <p>
          We may update these terms. The version you accepted is saved with each registration. Questions? {email ? <a href={`mailto:${email}`} className="text-link underline">{email}</a> : <PolicyLink href="/contact">Contact us</PolicyLink>}.
        </p>
      ),
    },
  ];
  return <PolicyPage title="Terms and conditions" intro="Please read before you register." path="/terms" sections={sections} />;
}

function Refunds() {
  return (
    <section id="refunds" aria-labelledby="refunds-title" className="scroll-mt-6 rounded-panel border-[1.5px] border-peach bg-peach-light p-7">
      <h2 id="refunds-title" className="flex items-center gap-3 text-[26px] leading-8">
        <Icon name="refund" size={26} className="text-rust" />
        No returns, no refunds
      </h2>
      <div className="mt-4 flex flex-col gap-4 leading-7">
        <p className="font-medium">
          All registrations are final. Registration fees are not refundable and cannot be transferred to another person or event, whether or not you finish the run, submit proof or receive your medal in the window. Medals, t-shirts and other items cannot be returned or exchanged.
        </p>
        <p className="font-semibold">The only exceptions</p>
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>Failed or double payments are reversed by our payment partner to your original method, usually within 7 working days.</li>
          <li>A medal that arrives damaged is replaced if you send a photo from your dashboard within 48 hours of delivery.</li>
          <li>If Streion cancels an event, you can move to another event or get your fee back.</li>
        </ul>
      </div>
    </section>
  );
}
