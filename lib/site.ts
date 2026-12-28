/**
 * Site-wide copy and links. The announcement moves to the `announcements` table in Step 2;
 * until then this sample (from design 00) is shown.
 */
export const SITE = {
  name: "Streion",
  collection: "Sunrise to Starlight",
  hashtag: "#RunStreion",
  tagline: "Virtual runs that celebrate India, one region and one metal medal at a time.",
  copyright: "© 2026 Streion. Made in India.",
  // Open decision: social handles and the WhatsApp help number. Icons show only once a URL is set.
  social: {
    instagram: null as string | null,
    youtube: null as string | null,
    whatsapp: null as string | null,
  },
  sampleAnnouncement: {
    text: "Republic Day Run 2027 is open. Run any day from 20 to 31 January.",
    link: { label: "See the run", href: "/events" },
  },
} as const;

export type NavItem = { label: string; href: string };

export const MAIN_NAV: readonly NavItem[] = [
  { label: "Events", href: "/events" },
  { label: "The Collection", href: "/collection" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Gallery", href: "/gallery" },
  { label: "Reviews", href: "/reviews" },
  { label: "FAQ", href: "/faq" },
];

export const FOOTER_NAV: readonly { heading: string; links: readonly NavItem[] }[] = [
  {
    heading: "Events",
    links: [
      { label: "India series", href: "/events" },
      { label: "Season passes", href: "/passes" },
      { label: "Festival specials", href: "/events?status=upcoming" },
      { label: "Exclusive runs", href: "/events?status=exclusive" },
      { label: "Team and school runs", href: "/teams" },
    ],
  },
  {
    heading: "Community",
    links: [
      { label: "Gallery", href: "/gallery" },
      { label: "Reviews", href: "/reviews" },
      { label: "Region stories", href: "/stories" },
      { label: "Share your finish", href: "/gallery#share" },
    ],
  },
  {
    heading: "Help",
    links: [
      { label: "How it works", href: "/how-it-works" },
      { label: "FAQ", href: "/faq" },
      { label: "Shipping policy", href: "/shipping-policy" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "The Collection", href: "/collection" },
    ],
  },
];

export const LEGAL_NAV: readonly NavItem[] = [
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Refund policy", href: "/terms#refunds" },
];
