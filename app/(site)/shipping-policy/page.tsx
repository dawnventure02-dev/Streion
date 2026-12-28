import type { Metadata } from "next";
import { PolicyLink, PolicyPage, type PolicySection } from "@/components/legal/PolicyPage";

export const metadata: Metadata = { title: "Shipping policy", description: "When Streion medals ship, where we deliver and what to do if a parcel arrives damaged." };

const SECTIONS: PolicySection[] = [
  { id: "where", title: "Where we ship", body: <p>We ship to any address in India, free of charge. You can run anywhere in the world, but for now we can’t send medals abroad.</p> },
  { id: "when", title: "When your medal ships", body: <p>We usually review proof within two working days. Once it is approved we pack your medal and hand it to the courier, and email you a tracking link. Delivery times depend on your PIN code; the tracking page shows the courier’s estimate.</p> },
  { id: "address", title: "Your address", body: <p>Check your address and phone number at checkout. A parcel already being packed keeps the address you gave. If it comes back because the address was wrong or delivery was refused, sending it again is charged to you.</p> },
  { id: "damaged", title: "Damaged parcels", body: <p>If your medal arrives damaged, open Medal shipments on your dashboard within 48 hours of delivery and send a photo. We send a replacement at no cost.</p> },
  { id: "lost", title: "Late or lost parcels", body: <p>If tracking hasn’t moved for a week, <PolicyLink href="/contact">contact us</PolicyLink> with your bib number and we’ll take it up with the courier.</p> },
  { id: "returns", title: "Returns", body: <p>All registrations are final and items can’t be returned or exchanged. The few exceptions are in the <PolicyLink href="/terms#refunds">Terms</PolicyLink>.</p> },
];

export default function ShippingPolicyPage() {
  return <PolicyPage title="Shipping policy" intro="How your medal gets from us to you." path="/shipping-policy" sections={SECTIONS} />;
}
