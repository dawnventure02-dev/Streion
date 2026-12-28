/**
 * Seed content for a fresh database (Step 2).
 *
 * Sources: region titles, states, medal designs, dishes, opening months, festival specials and the
 * West postcards come from the design files (docs/design, 02 Events, 03 Event Detail, 04 The Collection).
 *
 * DRAFT, to confirm before launch (see docs/SPEC.md "Launch checklist and open decisions"):
 * - region dates and prices follow the Season 1 calendar (₹599 live, ₹749 catch-up), but the anchor
 *   festivals for Himalayas, Northeast, South and Desert are estimates: check each one before publishing
 * - other prices and GST rates (from the designs: ₹699 festival, ₹399 t-shirt, ₹999 board)
 * - festival event dates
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
  /** Season 1 calendar (December 2026). Registration closes the day before the run window opens. */
  opens: string;
  closes: string;
  runFrom: string;
  runTo: string;
  /** The festival or day the edition is built around. */
  anchor: string;
};

const REGION_CONTENT: RegionSeed[] = [
  {
    slug: "himalayas",
    tagline: "Where prayer flags meet the sky",
    states: ["Jammu & Kashmir", "Ladakh", "Himachal Pradesh", "Uttarakhand"],
    frontText: "Snow peaks, a monastery and a dharma wheel",
    dishes: ["Apple", "Kahwa"],
    backPattern: "Paisley pattern",
    opens: "2027-08-21",
    closes: "2027-09-17",
    runFrom: "2027-09-18",
    runTo: "2027-09-24",
    anchor: "the Ladakh Festival in Leh",
  },
  {
    slug: "northwest",
    tagline: "Forts, dunes and desert stars",
    states: ["Punjab", "Chandigarh", "Haryana", "Rajasthan"],
    frontText: "A desert fort, camels and a full moon",
    dishes: ["Lassi", "Dal baati"],
    backPattern: "Star and flower block print",
    opens: "2028-01-17",
    closes: "2028-02-06",
    runFrom: "2028-02-07",
    runTo: "2028-02-13",
    anchor: "the Jaisalmer Desert Festival",
  },
  {
    slug: "gangetic-plains",
    tagline: "A thousand lamps on the Ganga",
    states: ["Delhi", "Uttar Pradesh", "Bihar"],
    frontText: "The Taj Mahal and lamp-lit ghats",
    dishes: ["Litti chokha", "Petha"],
    backPattern: "Tulip motifs",
    opens: "2027-02-27",
    closes: "2027-03-19",
    runFrom: "2027-03-20",
    runTo: "2027-03-26",
    anchor: "Holi",
  },
  {
    slug: "west",
    tagline: "From the White Rann to the Gateway",
    states: ["Gujarat", "Maharashtra", "Goa", "Dadra & Nagar Haveli and Daman & Diu"],
    frontText: "The White Rann, the Gateway of India and the Mumbai local",
    dishes: ["Vada pav", "Dhokla"],
    backPattern: "Warli figures",
    opens: "2027-04-08",
    closes: "2027-04-28",
    runFrom: "2027-04-29",
    runTo: "2027-05-08",
    anchor: "Maharashtra Day",
  },
  {
    slug: "central",
    tagline: "In the heart of tiger country",
    states: ["Madhya Pradesh", "Chhattisgarh"],
    frontText: "A tiger, a temple spire and waterfalls",
    dishes: ["Poha", "Jalebi"],
    backPattern: "Scalloped Gond-style rows",
    opens: "2027-07-03",
    closes: "2027-07-23",
    runFrom: "2027-07-24",
    runTo: "2027-08-02",
    anchor: "International Tiger Day",
  },
  {
    slug: "east",
    tagline: "Where the sun chariot rolls",
    states: ["West Bengal", "Sikkim", "Jharkhand", "Odisha"],
    frontText: "Howrah Bridge, a yellow taxi and the Konark wheel",
    dishes: ["Rosogolla", "Mishti doi"],
    backPattern: "Konark wheels and red dots",
    opens: "2027-06-10",
    closes: "2027-06-30",
    runFrom: "2027-07-01",
    runTo: "2027-07-10",
    anchor: "the Rath Yatra in Puri",
  },
  {
    slug: "northeast",
    tagline: "Where India sees first light",
    states: ["Assam", "Arunachal Pradesh", "Nagaland", "Manipur", "Mizoram", "Tripura", "Meghalaya"],
    frontText: "A rhino, a hornbill and tea hills at sunrise",
    dishes: ["Momos", "Assam tea"],
    backPattern: "Woven textile bands",
    opens: "2027-11-10",
    closes: "2027-11-30",
    runFrom: "2027-12-01",
    runTo: "2027-12-10",
    anchor: "the Hornbill Festival in Nagaland",
  },
  {
    slug: "south",
    tagline: "Temple towers and backwaters",
    states: ["Karnataka", "Kerala", "Tamil Nadu", "Andhra Pradesh", "Telangana", "Puducherry", "Andaman & Nicobar", "Lakshadweep"],
    frontText: "A temple tower, palms and a houseboat",
    dishes: ["Dosa", "Filter coffee"],
    backPattern: "Temple-border triangles",
    opens: "2027-12-13",
    closes: "2028-01-02",
    runFrom: "2028-01-03",
    runTo: "2028-01-09",
    anchor: "Chennai’s Margazhi music season",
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
  return c;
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
  isPublished?: boolean;
  isCatchUp?: boolean;
};

/** Season 1 calendar, "Pass timeline". */
export const LIVE_PRICE_PAISE = 59_900;
export const CATCH_UP_PRICE_PAISE = 74_900;

const REGION_EVENTS: EventSeed[] = REGION_ROWS.map((r) => ({
  slug: r.slug,
  type: "region",
  regionSlug: r.slug,
  title: r.tagline,
  story:
    `Run the ${r.name} from wherever you are, through ${listJoin(r.states)}. ` +
    `Your medal carries ${r.frontText.charAt(0).toLowerCase()}${r.frontText.slice(1)}, ` +
    `with ${listJoin(r.dishes).toLowerCase()} in the enamel roundel on the back. ` +
    `This edition runs around ${schedule(r.slug).anchor}.`,
  distancesKm: [5, 10, 21, 42],
  // Open decision: whether cycling counts.
  activities: ["run", "walk"],
  opensAt: ist(schedule(r.slug).opens),
  registrationClosesAt: ist(schedule(r.slug).closes, "23:59:59"),
  runWindowStart: schedule(r.slug).runFrom,
  runWindowEnd: schedule(r.slug).runTo,
  returnsLabel: "Catch-up in March 2028",
  entryPaise: LIVE_PRICE_PAISE,
  tshirtPaise: 39_900,
}));

/**
 * The catch-up window, 1 to 14 March 2028: any missed region, at the catch-up price.
 * Kept unpublished until February 2028; publish them in the admin panel then.
 */
const CATCH_UP_EVENTS: EventSeed[] = REGION_EVENTS.map((e) => ({
  ...e,
  slug: `${e.slug}-catch-up`,
  title: `${e.title} (catch-up)`,
  opensAt: ist("2028-02-15"),
  registrationClosesAt: ist("2028-03-14", "23:59:59"),
  runWindowStart: "2028-03-01",
  runWindowEnd: "2028-03-14",
  returnsLabel: undefined,
  entryPaise: CATCH_UP_PRICE_PAISE,
  isPublished: false,
  isCatchUp: true,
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
    // Unpublished: the Northern Plains edition is the season's Holi run, in the same weeks.
    isPublished: false,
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

export const EVENT_ROWS: EventSeed[] = [...REGION_EVENTS, ...CATCH_UP_EVENTS, ...FESTIVAL_EVENTS, ...PAST_EVENTS];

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
    answer: "You pick a distance and complete it wherever you are: a park, a treadmill, your street. Send your proof by your deadline and we send your medal home.",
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
    answer: "Any region you missed reopens once, in the catch-up window from 1 to 14 March 2028.",
  },
];

/** Season 1 passes: 10% and 5% off the live price of the medals they cover. On-sale dates: lib/passes.ts. */
export const PASS_PRICES = [
  { kind: "founders_pass", name: "Founders Pass, all 8 medals", pricePaise: 431_300 },
  { kind: "series_pass", name: "Series Pass, medals 2 to 8", pricePaise: 398_300 },
] as const;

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

/** One story per region (/stories). Drafts: check every fact before launch. Blank lines separate paragraphs. */
export const STORIES: { regionSlug: string; slug: string; title: string; summary: string; body: string }[] = [
  {
    regionSlug: "himalayas",
    slug: "kahwa-in-kashmir",
    title: "Kahwa, the tea that starts a Kashmiri morning",
    summary: "Green tea, saffron and almonds, poured from a copper samovar.",
    body: `On a cold morning in Srinagar, tea often means kahwa: green tea simmered with saffron, cardamom and cinnamon, then poured over slivers of almond.

It is traditionally kept hot in a samovar, a metal urn with a chamber for glowing charcoal in the middle. The tea stays warm around it while guests come and go.

You will find a cup of kahwa in the enamel roundel on the back of the Himalayas medal, next to the region’s other favourite, the apple.`,
  },
  {
    regionSlug: "northwest",
    slug: "mirror-work-of-kutch",
    title: "The mirrors of Kutch",
    summary: "How small pieces of glass turned desert embroidery into light.",
    body: `In Kutch, embroiderers stitch small mirrors into cloth. Each one is held by a ring of tight stitches, so no glue and no hole is needed.

Different communities have their own stitches, colours and patterns, and many learn them at home from their mothers and grandmothers. Look closely and a skirt or a wall hanging can tell you who made it.

The same villages are known for ajrakh, a block-printed cloth in deep blue and red that goes through many rounds of washing, printing and dyeing.`,
  },
  {
    regionSlug: "gangetic-plains",
    slug: "dev-deepawali-in-varanasi",
    title: "The night Varanasi lights its ghats",
    summary: "Fifteen days after Diwali, lamps line the steps of the Ganga.",
    body: `Diwali ends, and Varanasi is not finished. On the full moon of Kartik, about fifteen days later, the city celebrates Dev Deepawali.

At dusk, clay lamps are set out along the ghats, the long flights of steps that lead down to the Ganga. From a boat on the river the whole bank seems to glow.

The diya on the Northern Plains medal is a nod to that evening.`,
  },
  {
    regionSlug: "west",
    slug: "the-mumbai-local",
    title: "The train that slides on your medal",
    summary: "From India’s first passenger train to the Mumbai local.",
    body: `On 16 April 1853, India’s first passenger train ran from Bori Bunder in Bombay to Thane, a trip of about 34 kilometres.

The line grew into the Mumbai local, the suburban railway that carries millions of people every working day. Regulars have their own coach, their own corner and their own friends for the ride.

That is why the Konkan and Sahyadri medal has a small train that slides along its own track.`,
  },
  {
    regionSlug: "central",
    slug: "poha-jalebi-in-indore",
    title: "Poha, jalebi and a market that changes shifts",
    summary: "Breakfast in Indore, and a jewellery street that becomes a kitchen at night.",
    body: `In Indore, breakfast is poha: flattened rice, lightly spiced, topped with sev, onion and a squeeze of lemon. A hot jalebi on the side is not dessert. It is part of the plate.

The city eats late, too. Sarafa Bazaar is a jewellery market by day. When the shops close, food stalls take over the same street and stay busy past midnight.

Both dishes are on the back of the Central Heartland medal.`,
  },
  {
    regionSlug: "east",
    slug: "the-wheels-of-konark",
    title: "The wheels of Konark",
    summary: "A temple built as a chariot for the sun.",
    body: `The Sun Temple at Konark, on the coast of Odisha, was built in the 13th century in the shape of a giant chariot for Surya, the sun god.

Twenty-four carved stone wheels line its base, and seven stone horses pull it towards the sea. Each wheel is taller than a person and covered in fine carving.

UNESCO listed the temple as a World Heritage Site in 1984. Its wheel is the emblem of the Eastern Shores.`,
  },
  {
    regionSlug: "northeast",
    slug: "living-root-bridges",
    title: "Bridges that grow",
    summary: "In Meghalaya, people guide tree roots across rivers, and wait.",
    body: `In the hills of Meghalaya, some bridges are not built. They are grown.

Khasi and Jaintia villagers guide the roots of rubber fig trees across a stream, often along a frame of bamboo or a hollowed trunk. Over years the roots reach the far bank, take hold and thicken.

Because the bridge is alive, it gets stronger with age, which is useful in one of the wettest places on Earth.`,
  },
  {
    regionSlug: "south",
    slug: "snake-boats-of-kerala",
    title: "A hundred oars, one song",
    summary: "The snake boats that race on Kerala’s backwaters.",
    body: `Kerala’s chundan vallam, or snake boat, is long, low and narrow, with a stern that rises high out of the water like a raised hood.

Around a hundred people can row one boat. They keep time by singing vanchipattu, the boat songs, so that every oar enters the water together.

The best-known race is the Nehru Trophy, held on Punnamada Lake in Alappuzha. The boat on the South and Islands medal is ready for it.`,
  },
];
