/**
 * Seed content for a fresh database (Step 2).
 *
 * Sources: region titles, states, medal designs, dishes, opening months, festival specials and the
 * West postcards come from the design files (docs/design, 02 Events, 03 Event Detail, 04 The Collection).
 *
 * DRAFT, to confirm before launch (see docs/SPEC.md "Launch checklist and open decisions"):
 * - prices and GST rates (taken from the designs: ₹799 region, ₹699 festival, ₹399 t-shirt, ₹999 board)
 * - exact open, close and run-window dates
 * - event stories, FAQ answers and the two sample past events
 */
import { REGIONS, medalBack, medalFront } from "@/lib/regions";

/** "2027-01-31" + "23:59:59" -> that instant in IST. */
export const ist = (day: string, time = "00:00:00") => new Date(`${day}T${time}+05:30`);

type RegionSeed = {
  slug: string;
  tagline: string;
  states: string[];
  frontText: string;
  dishes: string[];
  backPattern: string;
  /** First day registrations open; the run window and registration run to `closes`. */
  opens: string;
  closes: string;
};

const REGION_CONTENT: RegionSeed[] = [
  {
    slug: "himalayas",
    tagline: "Where prayer flags meet the sky",
    states: ["Jammu & Kashmir", "Ladakh", "Himachal Pradesh", "Uttarakhand"],
    frontText: "Snow peaks, a monastery and a dharma wheel",
    dishes: ["Apple", "Kahwa"],
    backPattern: "Paisley pattern",
    opens: "2026-11-15",
    closes: "2027-02-10",
  },
  {
    slug: "northwest",
    tagline: "Forts, dunes and desert stars",
    states: ["Punjab", "Chandigarh", "Haryana", "Rajasthan"],
    frontText: "A desert fort, camels and a full moon",
    dishes: ["Lassi", "Dal baati"],
    backPattern: "Star and flower block print",
    opens: "2027-05-01",
    closes: "2027-07-31",
  },
  {
    slug: "gangetic-plains",
    tagline: "A thousand lamps on the Ganga",
    states: ["Delhi", "Uttar Pradesh", "Bihar"],
    frontText: "The Taj Mahal and lamp-lit ghats",
    dishes: ["Litti chokha", "Petha"],
    backPattern: "Tulip motifs",
    opens: "2027-03-01",
    closes: "2027-05-31",
  },
  {
    slug: "west",
    tagline: "From the White Rann to the Gateway",
    states: ["Gujarat", "Maharashtra", "Goa", "Dadra & Nagar Haveli and Daman & Diu"],
    frontText: "The White Rann, the Gateway of India and the Mumbai local",
    dishes: ["Vada pav", "Dhokla"],
    backPattern: "Warli figures",
    opens: "2026-11-15",
    closes: "2027-02-10",
  },
  {
    slug: "central",
    tagline: "In the heart of tiger country",
    states: ["Madhya Pradesh", "Chhattisgarh"],
    frontText: "A tiger, a temple spire and waterfalls",
    dishes: ["Poha", "Jalebi"],
    backPattern: "Scalloped Gond-style rows",
    opens: "2027-06-01",
    closes: "2027-08-31",
  },
  {
    slug: "east",
    tagline: "Where the sun chariot rolls",
    states: ["West Bengal", "Sikkim", "Jharkhand", "Odisha"],
    frontText: "Howrah Bridge, a yellow taxi and the Konark wheel",
    dishes: ["Rosogolla", "Mishti doi"],
    backPattern: "Konark wheels and red dots",
    opens: "2027-02-01",
    closes: "2027-04-30",
  },
  {
    slug: "northeast",
    tagline: "Where India sees first light",
    states: ["Assam", "Arunachal Pradesh", "Nagaland", "Manipur", "Mizoram", "Tripura", "Meghalaya"],
    frontText: "A rhino, a hornbill and tea hills at sunrise",
    dishes: ["Momos", "Assam tea"],
    backPattern: "Woven textile bands",
    opens: "2027-07-01",
    closes: "2027-09-30",
  },
  {
    slug: "south",
    tagline: "Temple towers and backwaters",
    states: ["Karnataka", "Kerala", "Tamil Nadu", "Andhra Pradesh", "Telangana", "Puducherry", "Andaman & Nicobar", "Lakshadweep"],
    frontText: "A temple tower, palms and a houseboat",
    dishes: ["Dosa", "Filter coffee"],
    backPattern: "Temple-border triangles",
    opens: "2027-04-01",
    closes: "2027-06-30",
  },
];

function listJoin(items: string[]) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export const REGION_ROWS = REGIONS.map((r) => {
  const c = REGION_CONTENT.find((x) => x.slug === r.slug);
  if (!c) throw new Error(`No seed content for region ${r.slug}`);
  return {
    number: r.number,
    slug: r.slug,
    name: r.name,
    tagline: c.tagline,
    states: c.states,
    frontText: c.frontText,
    dishes: c.dishes,
    backPattern: c.backPattern,
    color: r.color,
    tint: r.tint,
    medalFrontUrl: medalFront(r.number),
    medalBackUrl: medalBack(r.number),
  };
});

const schedule = (slug: string) => {
  const c = REGION_CONTENT.find((x) => x.slug === slug);
  if (!c) throw new Error(`No schedule for region ${slug}`);
  return { opens: c.opens, closes: c.closes };
};

export type EventSeed = {
  slug: string;
  type: "region" | "festival" | "exclusive";
  regionSlug?: string;
  title: string;
  story: string;
  distancesKm: number[];
  activities: ("run" | "walk" | "cycle")[];
  opensAt: Date;
  registrationClosesAt: Date;
  runWindowStart: string;
  runWindowEnd: string;
  returnsLabel?: string;
  isExclusive?: boolean;
  /** Entry price in paise (draft). */
  entryPaise: number;
  tshirtPaise?: number;
};

const REGION_EVENTS: EventSeed[] = REGION_ROWS.map((r) => ({
  slug: r.slug,
  type: "region",
  regionSlug: r.slug,
  title: r.tagline,
  story:
    `Run the ${r.name} from wherever you are, through ${listJoin(r.states)}. ` +
    `Your medal carries ${r.frontText.charAt(0).toLowerCase()}${r.frontText.slice(1)}, ` +
    `with ${listJoin(r.dishes).toLowerCase()} in the enamel roundel on the back.`,
  distancesKm: [5, 10, 21, 42],
  // Open decision: whether cycling counts.
  activities: ["run", "walk"],
  opensAt: ist(schedule(r.slug).opens),
  registrationClosesAt: ist(schedule(r.slug).closes, "23:59:59"),
  runWindowStart: schedule(r.slug).opens,
  runWindowEnd: schedule(r.slug).closes,
  entryPaise: 79_900,
  tshirtPaise: 39_900,
}));

const FESTIVAL_EVENTS: EventSeed[] = [
  {
    slug: "republic-day-run-2027",
    type: "festival",
    title: "Republic Day Run 2027",
    story: "Celebrate the Republic with a run any day from 20 to 31 January. Pick 5 or 10 km, or go for 26 km for the 26th.",
    distancesKm: [5, 10, 26],
    activities: ["run", "walk"],
    opensAt: ist("2026-12-01"),
    registrationClosesAt: ist("2027-01-31", "23:59:59"),
    runWindowStart: "2027-01-20",
    runWindowEnd: "2027-01-31",
    returnsLabel: "Returns January 2028",
    entryPaise: 69_900,
  },
  {
    slug: "holi-colour-run-2027",
    type: "festival",
    title: "Holi Colour Run",
    story: "Welcome spring with a run in the colours of Holi. Run 5 or 10 km during the festival fortnight.",
    distancesKm: [5, 10],
    activities: ["run", "walk"],
    opensAt: ist("2027-02-15"),
    registrationClosesAt: ist("2027-03-31", "23:59:59"),
    runWindowStart: "2027-03-15",
    runWindowEnd: "2027-03-31",
    entryPaise: 69_900,
  },
  {
    slug: "monsoon-miles-2027",
    type: "festival",
    title: "Monsoon Miles",
    story: "The long-distance special for the rainy season. Run a half or a full marathon between July and August.",
    distancesKm: [21, 42],
    activities: ["run", "walk"],
    opensAt: ist("2027-06-15"),
    registrationClosesAt: ist("2027-08-31", "23:59:59"),
    runWindowStart: "2027-07-01",
    runWindowEnd: "2027-08-31",
    entryPaise: 79_900,
  },
];

/** Samples so the Past states can be built and tested: one returns, one never will. */
const PAST_EVENTS: EventSeed[] = [
  {
    slug: "diwali-lights-run-2026",
    type: "festival",
    title: "Diwali Lights Run 2026",
    story: "A festival-of-lights run through the Diwali fortnight.",
    distancesKm: [5, 10],
    activities: ["run", "walk"],
    opensAt: ist("2026-09-15"),
    registrationClosesAt: ist("2026-11-08", "23:59:59"),
    runWindowStart: "2026-10-20",
    runWindowEnd: "2026-11-08",
    returnsLabel: "Returns October 2027",
    entryPaise: 69_900,
  },
  {
    slug: "freedom-run-2026",
    type: "exclusive",
    title: "Freedom Run 2026",
    story: "A one-time run for Independence Day week, with a medal made only once.",
    distancesKm: [5, 10],
    activities: ["run", "walk"],
    opensAt: ist("2026-07-15"),
    registrationClosesAt: ist("2026-08-15", "23:59:59"),
    runWindowStart: "2026-08-08",
    runWindowEnd: "2026-08-15",
    isExclusive: true,
    entryPaise: 69_900,
  },
];

export const EVENT_ROWS: EventSeed[] = [...REGION_EVENTS, ...FESTIVAL_EVENTS, ...PAST_EVENTS];

/** Past samples keep their prices for old orders, but those products are inactive. */
export const PAST_EVENT_SLUGS = new Set(PAST_EVENTS.map((e) => e.slug));

/** Six postcards for the West run (design 03). */
export const WEST_POSTCARDS = [
  { place: "White Rann of Kutch", state: "Gujarat", story: "One of the largest salt deserts in the world, white as far as you can see." },
  { place: "Gir forest", state: "Gujarat", story: "The only place where Asiatic lions still live in the wild." },
  { place: "Moti Daman Fort", state: "Daman", story: "A lighthouse stands inside the old fort walls by the sea." },
  { place: "The Mumbai local", state: "Maharashtra", story: "Millions ride it every day. Your medal’s train slides on its own track." },
  { place: "Sahyadri hill forts", state: "Maharashtra", story: "Rajgad, Sinhagad and dozens more crown the Western Ghats." },
  { place: "Goa’s coast", state: "Goa", story: "Your finish line, with a slice of bebinca waiting." },
];

/** "About this run" on the West page (questions from design 03; answers are drafts). */
export const WEST_EVENT_FAQ = [
  {
    question: "Can I split 21 km across several days?",
    answer: "Yes. Add up as many activities as you like before your proof deadline, and submit each one. They add up to your distance.",
  },
  {
    question: "Does treadmill distance count?",
    answer: "Yes. Upload a photo or screenshot that shows the distance, the date and the activity.",
  },
  {
    question: "What if I miss my proof deadline?",
    answer: "The run closes without a medal, and registrations are not refundable. Your dashboard shows how many days you have left.",
  },
  {
    question: "Can my whole family run it together?",
    answer: "Yes. Each adult registers on their own account and gets their own medal. Children can take part through a family or school team run.",
  },
];

/** General FAQ (questions and topics from design 07; answers are drafts that follow the spec's rules). */
export const FAQ_ROWS: { topic: string; question: string; answer: string; isFeatured?: boolean }[] = [
  {
    topic: "Getting started",
    question: "What is a virtual run?",
    answer: "You pick a distance and complete it wherever you are: a park, a treadmill, your street. Send your proof within 30 days and we send your medal home.",
    isFeatured: true,
  },
  {
    topic: "Getting started",
    question: "Who can take part?",
    answer: "Anyone aged 18 or over with a delivery address in India. Younger runners can join through a family or school team run.",
  },
  {
    topic: "Getting started",
    question: "Can I run from outside India?",
    answer: "Yes, you can run anywhere. For now we ship medals only to addresses in India.",
  },
  {
    topic: "Distance and tracking",
    question: "Which activities count?",
    answer: "Running, walking, jogging and treadmill sessions all count. Each event lists the activities it accepts.",
  },
  {
    topic: "Distance and tracking",
    question: "How do I submit my distance?",
    answer: "From your dashboard, paste a shared activity link (Strava works best) or upload a screenshot that shows the distance, the date and your name.",
    isFeatured: true,
  },
  {
    topic: "Distance and tracking",
    question: "Can I split the distance across days?",
    answer: "Yes. Submit each activity before your deadline and they add up to your distance.",
  },
  {
    topic: "Distance and tracking",
    question: "What if my proof is rejected?",
    answer: "We tell you why on your dashboard and by email. Send a clearer screenshot or another activity before your deadline.",
  },
  {
    topic: "Medals and shipping",
    question: "When will my medal arrive?",
    answer: "We usually review proof within two working days, then pack and ship your medal. You get a tracking link by email.",
  },
  {
    topic: "Medals and shipping",
    question: "Is shipping free?",
    answer: "Yes, to any address in India.",
    isFeatured: true,
  },
  {
    topic: "Medals and shipping",
    question: "My medal arrived damaged. What now?",
    answer: "Report it from the shipment on your dashboard within 48 hours, with a photo, and we send a replacement.",
  },
  {
    topic: "Payments and refunds",
    question: "How can I pay?",
    answer: "UPI, cards and net banking, through Razorpay.",
  },
  {
    topic: "Payments and refunds",
    question: "Can I get a refund?",
    answer:
      "No. All registrations are final, with no returns or refunds. If money left your account but the payment failed, it comes back automatically. If you were charged twice, contact us and we return the extra payment.",
    isFeatured: true,
  },
  {
    topic: "Teams and offices",
    question: "Can I run as a team?",
    answer: "Yes. Each runner registers on their own account. For a private run with your own certificates, see Team and school runs.",
  },
  {
    topic: "Teams and offices",
    question: "Do you run office or school events?",
    answer: "Yes. Tell us about your group on the Teams page and we set up a private run.",
  },
  {
    topic: "The collection",
    question: "Do I have to finish all eight regions?",
    answer: "No. Each medal stands on its own. Finish all eight to unlock the board.",
  },
  {
    topic: "The collection",
    question: "What if I miss a region?",
    answer: "Past regions will reopen for catch-up windows. We announce the dates on the Events page and by email to everyone who opted in.",
  },
];

/** Draft prices. */
export const BOARD_PRICE_PAISE = 99_900;
export const GST_RATE = "18.00";

export const ALLOWED_PROOF_DOMAINS = ["strava.com", "strava.app.link", "connect.garmin.com", "nike.com"];

export const ANNOUNCEMENT = {
  text: "Republic Day Run 2027 is open. Run any day from 20 to 31 January.",
  linkLabel: "See the run",
  linkHref: "/events/republic-day-run-2027",
  startsAt: ist("2026-12-01"),
  endsAt: ist("2027-01-31", "23:59:59"),
};
