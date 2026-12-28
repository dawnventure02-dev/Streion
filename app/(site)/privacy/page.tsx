import type { Metadata } from "next";
import { PolicyLink, PolicyPage, type PolicySection } from "@/components/legal/PolicyPage";
import { supportEmail } from "@/lib/support";

export const metadata: Metadata = { title: "Privacy policy", description: "What Streion collects, why, who helps us run the service, and how to download or delete your data." };

/* DRAFT for lawyer review against the Digital Personal Data Protection Act, 2023. Keep it true to what the code does. */
export default function PrivacyPage() {
  const email = supportEmail();
  const contact = email ? <a href={`mailto:${email}`} className="text-link underline">{email}</a> : <PolicyLink href="/contact">our Contact page</PolicyLink>;
  const sections: PolicySection[] = [
    {
      id: "collect",
      title: "What we collect",
      body: (
        <ul>
          <li>Your account: name, email, mobile number and password. Passwords are stored scrambled; we can’t read them.</li>
          <li>Your registration: event, distance, bib name, t-shirt size and the address your medal goes to.</li>
          <li>Your proof: the activity link or screenshot you send, its date and distance.</li>
          <li>Your payment: the amount, status and Razorpay’s reference. We never receive your card or UPI details.</li>
          <li>What you choose to share: reviews, photos and messages to us.</li>
        </ul>
      ),
    },
    { id: "use", title: "Why we use it", body: <p>To run your registration, check your proof, ship your medal, send the emails a registration needs, answer your messages, keep the site safe, and keep the records tax law asks for. News about new regions is sent only if you ask for it. We do not sell your data or use it for advertising.</p> },
    {
      id: "share",
      title: "Who helps us",
      body: (
        <>
          <p>These companies handle data for us, only to provide their service:</p>
          <ul>
            <li>Supabase: database, log-in and file storage</li>
            <li>Vercel: website hosting</li>
            <li>Cloudflare: checking that forms are sent by people, not robots</li>
            <li>Razorpay: payments</li>
            <li>Resend: email</li>
            <li>Our courier: your name, address and phone number, to deliver your parcel</li>
          </ul>
          <p>Some of them may process data outside India. We may also share data when the law requires it.</p>
        </>
      ),
    },
    {
      id: "public",
      title: "What other people can see",
      body: <p>Nothing about you is public unless you share it. Reviews and approved photos show your first name and last initial. We remove location data from photos before we store them. You can delete a review or photo, or switch the gallery off, from your dashboard.</p>,
    },
    { id: "keep", title: "How long we keep it", body: <p>Proof screenshots are deleted 12 months after your run is verified. Your account and registrations stay until you delete your account. Payment and invoice records stay for as long as tax law requires, even after that.</p> },
    { id: "rights", title: "Your choices", body: <p>From Profile and data on your dashboard you can correct your details, download everything we hold about you, change your email settings and delete your account. To withdraw consent or make a complaint, write to us at {contact}. If you are not satisfied, you can go to the Data Protection Board of India.</p> },
    { id: "children", title: "Children", body: <p>Accounts are for people aged 18 and over. School and family runs are registered by a teacher or parent, and we do not knowingly collect a child’s data without a parent’s consent.</p> },
    { id: "cookies", title: "Cookies", body: <p>We use essential cookies to keep you logged in and your forms safe. If we count visits, we ask you first.</p> },
    { id: "security", title: "Security", body: <p>Data travels over encrypted connections. Proof is kept in private storage and seen only by our reviewers. If a breach affects you, we will tell you and the authorities as the law requires.</p> },
    { id: "contact", title: "Changes and contact", body: <p>When this policy changes, the date at the top changes too. The version you accepted is saved with each registration. For anything about your data, write to us at {contact}.</p> },
  ];
  return <PolicyPage title="Privacy policy" intro="What we collect, why, and the choices you have." path="/privacy" sections={sections} />;
}
