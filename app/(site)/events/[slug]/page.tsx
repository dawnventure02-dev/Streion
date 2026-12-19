import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Board } from "@/components/board/Board";
import { Countdown } from "@/components/events/Countdown";
import { EventCard } from "@/components/events/EventCard";
import { EventNotifyForm } from "@/components/events/EventNotifyForm";
import { MedalGallery, type GalleryView } from "@/components/events/MedalGallery";
import { RegisterSection } from "@/components/events/RegisterSection";
import { MedalArt } from "@/components/medal/MedalArt";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FaqItem } from "@/components/ui/FaqItem";
import { Highlight } from "@/components/ui/Highlight";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { byStatusThenDate, eventBadge, specialMedal, type PublicEvent } from "@/lib/events";
import { formatDateOnly, formatDateRange, formatDay, formatDistances, plural } from "@/lib/format";
import { getEntryPrices } from "@/lib/prices";
import { getEventDetail, getPublicEvents, type EventDetail } from "@/lib/queries";

type Props = PageProps<"/events/[slug]">;

export async function generateStaticParams() {
  return (await getPublicEvents()).map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = (await getPublicEvents()).find((e) => e.slug === slug);
  if (!event) return { title: "Event not found" };
  return { title: event.region ? `${event.region.name}: ${event.title}` : event.title, description: event.story };
}

/**
 * Event page (design 03). Story first; the price appears only in the Register section at the bottom.
 * The slug is read inside Suspense so every card shares one instant page outline. An unknown slug
 * therefore shows "not found" (noindex) with status 200: the response has already started.
 */
export default function EventPage({ params }: Props) {
  return (
    <Suspense fallback={<EventSkeleton />}>
      {params.then(({ slug }) => (
        <EventContent slug={slug} />
      ))}
    </Suspense>
  );
}

/** The page's outline while an event loads: same columns, so nothing jumps. */
function EventSkeleton() {
  return (
    <div className="mx-auto max-w-content px-5 pt-7 pb-20 xl:px-0" role="status">
      <span className="sr-only">Loading this run</span>
      <div className="h-5 w-56 rounded-full bg-mist" />
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
        <div className="aspect-[640/580] rounded-panel bg-mist" />
        <div className="flex flex-col gap-5">
          <div className="h-[26px] w-40 rounded-full bg-mist" />
          <div className="h-[104px] rounded-input bg-mist" />
          <div className="h-16 rounded-input bg-mist" />
          <div className="h-40 rounded-input bg-mist" />
        </div>
      </div>
    </div>
  );
}

async function EventContent({ slug }: { slug: string }) {
  const [events, detail] = await Promise.all([getPublicEvents(), getEventDetail(slug)]);
  const event = events.find((e) => e.slug === slug);
  if (!event || !detail) notFound();

  const series = event.region
    ? { label: "India series", href: "/events" }
    : event.isExclusive
      ? { label: "Exclusive runs", href: "/events?status=exclusive" }
      : { label: "Festival specials", href: "/events" };
  const next = events.filter((e) => e.region && e.slug !== slug).sort(byStatusThenDate).slice(0, 4);

  return (
    <>
      <div className="mx-auto max-w-content px-5 pt-7 pb-20 xl:px-0">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 text-[14px] font-medium text-ink-2">
            <li>
              <Link href="/events" className="rounded-sm hover:text-ink">
                Events
              </Link>
            </li>
            <li className="flex items-center gap-2">
              <Icon name="chev-right" size={14} />
              <Link href={series.href} className="rounded-sm hover:text-ink">
                {series.label}
              </Link>
            </li>
            <li aria-current="page" className="flex items-center gap-2 font-bold text-ink">
              <Icon name="chev-right" size={14} />
              {event.region?.name ?? event.title}
            </li>
          </ol>
        </nav>
        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
          <MedalGallery views={galleryViews(event, detail)} tint={event.region?.tint ?? specialMedal(event.slug).tint} />
          <StoryPanel event={event} detail={detail} />
        </div>
      </div>

      {detail.stops.length > 0 ? <Route stops={detail.stops} open={event.status === "open"} /> : null}

      <div className="mx-auto max-w-content px-5 xl:px-0">
        {event.region && detail.medal ? <OnTheMedal event={event} medal={detail.medal} /> : null}
        <WhatYouGet event={event} />
        <SubmitYourRun />
        {detail.faq.length > 0 ? (
          <section className="grid gap-8 py-16 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-16" aria-labelledby="about-title">
            <SectionTitle id="about-title">About this run</SectionTitle>
            <div className="flex flex-col gap-3">
              {detail.faq.map((q, i) => (
                <FaqItem key={q.question} question={q.question} answer={q.answer} open={i === 0} />
              ))}
            </div>
          </section>
        ) : null}
        <TakePart event={event} detail={detail} />
      </div>

      <section className="bg-mist/60 py-20" aria-labelledby="next-title">
        <div className="mx-auto max-w-content px-5 xl:px-0">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <SectionTitle id="next-title">Next for your board</SectionTitle>
            <Button href="/events" variant="outline" size="sm" className="self-start">
              See all events
            </Button>
          </div>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {next.map((e) => (
              <li key={e.slug}>
                <EventCard event={e} className="h-full" />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

function galleryViews(event: PublicEvent, detail: EventDetail): GalleryView[] {
  const front = { label: "Front", art: <MedalArt event={event} sizes="(min-width: 1024px) 580px, 90vw" className="h-full" /> };
  if (!event.region || !detail.medal) return [front];
  const { name, number, color } = event.region;
  return [
    front,
    {
      label: "Back",
      art: (
        <span className="relative block h-full">
          <Image src={detail.medal.backUrl} alt={`${name} medal, back`} fill sizes="(min-width: 1024px) 580px, 90vw" className="object-contain" />
        </span>
      ),
    },
    {
      label: "Ribbon",
      art: (
        <span
          role="img"
          aria-label={`${name} ribbon`}
          className="mx-auto block h-full w-[42%]"
          style={{ background: `linear-gradient(90deg, ${color} 0 30%, #FFFFFF 30% 36%, ${color} 36% 64%, #FFFFFF 64% 70%, ${color} 70%)` }}
        />
      ),
    },
    {
      label: "On the board",
      art: (
        <span className="grid h-full place-items-center">
          <span className="block w-[76%]">
            <Board collected={[number]} />
          </span>
        </span>
      ),
    },
  ];
}

function StoryPanel({ event, detail }: { event: PublicEvent; detail: EventDetail }) {
  const badge = eventBadge(event);
  const timing: [string, string] =
    event.status === "open"
      ? ["Open till", formatDay(event.registrationClosesAt)]
      : event.status === "upcoming"
        ? ["Opens", formatDay(event.opensAt)]
        : ["Closed", formatDay(event.registrationClosesAt)];
  const facts: [IconName, string, string][] = [
    ["calendar", ...timing],
    ["clock", "Finish in", plural(detail.proofDays, "day")],
    event.postcardCount > 0
      ? ["postcard", "Postcards", `${event.postcardCount} to unlock`]
      : ["route", "Distances", formatDistances(event.distancesKm)],
  ];
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap gap-2.5">
        <Badge tone={badge.tone}>{badge.label}</Badge>
        {event.region ? (
          <Badge tone="count">
            {event.region.number} of 8: {event.region.name}
          </Badge>
        ) : null}
      </div>
      <h1 className="mt-4 text-[36px] leading-[42px] tracking-[-1px] md:text-[46px] md:leading-[52px] md:tracking-[-1.4px]">{event.title}</h1>
      <p className="mt-3 text-ink-2">
        {detail.medal ? detail.medal.states.join(", ") : `Run any day, ${formatDateRange(event.runWindowStart, event.runWindowEnd)}`}
      </p>
      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        {facts.map(([icon, label, value]) => (
          <div key={label} className="rounded-input border border-line bg-white px-4 py-3">
            <dt className="flex items-center gap-2 text-[13px] leading-5 font-medium text-ink-2">
              <Icon name={icon} size={18} />
              {label}
            </dt>
            <dd className="mt-1 text-[15px] leading-5 font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-[17px] leading-7">{event.story}</p>
      <p className="mt-5 flex items-start gap-2.5 text-[15px] leading-6 text-ink-2">
        <Icon name="medal" size={20} className="mt-0.5 text-ink" />
        Finishers get the metal medal, an e-certificate and an e-bib, with free shipping across India.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        {event.status === "open" ? (
          <Button href="#register" size="lg">
            Register for this run
          </Button>
        ) : event.status === "upcoming" ? (
          <Button href="#notify" size="lg">
            Notify me
          </Button>
        ) : (
          <Button href="/events?status=ongoing" size="lg">
            See open events
          </Button>
        )}
        <Button href={detail.stops.length > 0 ? "#route" : "#what-you-get"} size="lg" variant="outline">
          {detail.stops.length > 0 ? "See the route" : "What you get"}
        </Button>
      </div>
    </div>
  );
}

function Route({ stops, open }: { stops: EventDetail["stops"]; open: boolean }) {
  return (
    <section id="route" className="scroll-mt-4 bg-mist/70 py-20" aria-labelledby="route-title">
      <div className="mx-auto max-w-content px-5 xl:px-0">
        <SectionTitle id="route-title">
          Your <Highlight>route</Highlight> in {plural(stops.length, "postcard")}
        </SectionTitle>
        <p className="mt-3 max-w-[560px] text-ink-2">
          Each stop has a short story about the place. {open ? "They all open as soon as you register." : "They open for runners once they register."}
        </p>
        <ol className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-6">
          {stops.map((s) => (
            <li key={s.position} className="relative flex flex-col items-center">
              <span aria-hidden className="absolute top-4 left-1/2 hidden w-[calc(100%+16px)] border-t-2 border-dashed border-pastel-deep xl:block [li:last-child>&]:hidden" />
              <span className="relative grid size-8 place-items-center rounded-full border-2 border-ink bg-white text-[13px] font-bold">{s.position}</span>
              <div className="mt-4 flex w-full flex-1 flex-col rounded-[20px] border border-line bg-white p-4">
                <p className="text-[12px] leading-4 font-semibold text-ink-2">{s.state}</p>
                <h3 className="mt-1 text-[17px] leading-[22px]">{s.place}</h3>
                <p className="mt-auto flex items-center gap-1.5 pt-4 text-[12px] leading-4 text-ink-2">
                  <Icon name="lock" size={14} />
                  Opens when you register
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function OnTheMedal({ event, medal }: { event: PublicEvent; medal: NonNullable<EventDetail["medal"]> }) {
  const region = event.region!;
  const points: [IconName, string, string][] = [
    ["pin", "On the front", `${medal.frontText}.`],
    ["heart", "Two dishes", `${medal.dishes.join(" and ")}, in the enamel roundel on the back.`],
    ["board", "The back", `${medal.backPattern} around the roundel, with the ${region.name} states and Stage ${region.number} of 8.`],
    ["medal", "The ribbon", "In the region’s own enamel colour, to match the roundel."],
    ["spark", "On the board", "It locks into its own place on the Sunrise to Starlight board."],
  ];
  return (
    <section className="grid items-center gap-12 pt-20 pb-16 lg:grid-cols-2" aria-labelledby="medal-title">
      <div className="relative aspect-[560/520] rounded-panel bg-ink">
        <div className="absolute top-[7%] left-[5%] h-[56%] w-[60%]">
          <MedalArt event={event} sizes="(min-width: 1024px) 350px, 60vw" className="h-full" />
        </div>
        <div className="absolute right-[6%] bottom-[7%] h-[50%] w-[48%]">
          <Image src={medal.backUrl} alt={`${region.name} medal, back`} fill sizes="(min-width: 1024px) 280px, 48vw" className="object-contain" />
        </div>
      </div>
      <div>
        <SectionTitle id="medal-title">What’s on the medal</SectionTitle>
        <ul className="mt-8 flex flex-col gap-6">
          {points.map(([icon, title, text]) => (
            <li key={title} className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full" style={{ backgroundColor: region.tint }}>
                <Icon name={icon} size={20} />
              </span>
              <span>
                <span className="block text-[17px] leading-6 font-bold">{title}</span>
                <span className="block text-[15px] leading-6 text-ink-2">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function WhatYouGet({ event }: { event: PublicEvent }) {
  const items: [IconName, string, string][] = [
    ["medal", "Metal medal", "A die-cast piece with enamel colour and a printed ribbon."],
    ["certificate", "E-certificate", "With your name, distance and finish date."],
    ["bib", "E-bib", "Print it and pin it on for your run photos."],
    ...(event.postcardCount > 0
      ? [["postcard", plural(event.postcardCount, "postcard"), "Short stories about the places on your route."] as [IconName, string, string]]
      : []),
    ...(event.region ? [["board", "A place on your board", "Your board fills in as you collect regions."] as [IconName, string, string]] : []),
    ["truck", "Free shipping", "To any address in India."],
  ];
  return (
    <section id="what-you-get" className="scroll-mt-4 py-16" aria-labelledby="get-title">
      <div className="text-center">
        <SectionTitle id="get-title">What you get</SectionTitle>
      </div>
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(([icon, title, text]) => (
          <li key={title} className="flex items-center gap-5 rounded-card border border-line bg-white p-6">
            <span className="grid size-[52px] shrink-0 place-items-center rounded-full bg-pastel">
              <Icon name={icon} />
            </span>
            <span>
              <span className="block text-[17px] leading-6 font-bold">{title}</span>
              <span className="block text-[14px] leading-5 text-ink-2">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SubmitYourRun() {
  const ways: { icon: IconName; title: string; text: string; tags: string[] }[] = [
    { icon: "activity", title: "Paste a link", text: "Share your activity from your app and paste the link.", tags: ["Strava", "Garmin", "Nike"] },
    { icon: "upload", title: "Or upload a screenshot", text: "It should show the distance, the date and your name.", tags: ["JPG", "PNG", "HEIC"] },
    { icon: "check", title: "We review it", text: "A person checks every proof. Then your medal ships.", tags: ["E-certificate", "Tracking link"] },
  ];
  return (
    <section className="grid gap-10 rounded-panel border border-line bg-white p-7 md:p-12 lg:grid-cols-[1.1fr_2fr]" aria-labelledby="submit-title">
      <div>
        <h2 id="submit-title" className="text-[30px] leading-9 tracking-[-0.7px]">
          Submit your run your way
        </h2>
        <p className="mt-3 text-ink-2">Use the app you already have. Several activities can add up to your distance.</p>
      </div>
      <ul className="grid gap-8 sm:grid-cols-3">
        {ways.map((w) => (
          <li key={w.title}>
            <span className="grid size-12 place-items-center rounded-full bg-pastel">
              <Icon name={w.icon} size={22} />
            </span>
            <h3 className="mt-4 font-sans text-[17px] leading-6 font-bold">{w.title}</h3>
            <p className="mt-1 text-[14px] leading-5 text-ink-2">{w.text}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {w.tags.map((t) => (
                <li key={t}>
                  <Badge tone="soon">{t}</Badge>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The last section, by status: register (with the price), get a reminder, or why it is closed. */
async function TakePart({ event, detail }: { event: PublicEvent; detail: EventDetail }) {
  if (event.status === "open") {
    const prices = await getEntryPrices(event.slug);
    return (
      <TakePartShell
        id="register"
        title="Register"
        aside={
          <>
            <ul className="mt-5 flex flex-col gap-3 text-ink-2">
              <Point>Run on any day, {formatDateRange(event.runWindowStart, event.runWindowEnd)}.</Point>
              <Point>
                Send your proof within {plural(detail.proofDays, "day")} of your start date, and by {formatDay(detail.lastProofDeadline)} at the latest.
              </Point>
              <Point>
                {detail.runHasStarted
                  ? "Your start date is the day you pay."
                  : `Your start date is ${formatDateOnly(event.runWindowStart)}, when the run window opens, or the day you pay if that is later.`}
              </Point>
            </ul>
            <Countdown target={event.registrationClosesAt} label="Registrations close in" className="mt-8" />
          </>
        }
      >
        {prices ? (
          <RegisterSection
            slug={event.slug}
            distancesKm={event.distancesKm}
            activities={event.activities}
            prices={prices}
            tshirtLabel={`Add a ${event.region?.name ?? event.title} t-shirt`}
          />
        ) : (
          <p className="text-ink-2">Registration is paused for a moment. Please check back soon.</p>
        )}
      </TakePartShell>
    );
  }
  if (event.status === "upcoming") {
    return (
      <TakePartShell id="notify" title="Be there on day one" aside={<p className="mt-4 text-ink-2">Registrations open on {formatDay(event.opensAt)}. We’ll send one email that morning.</p>}>
        <EventNotifyForm slug={event.slug} />
      </TakePartShell>
    );
  }
  const closed = event.status === "closed";
  return (
    <TakePartShell
      id="closed"
      title={closed ? "Registrations closed" : (event.returnLabel ?? "This run has ended")}
      aside={
        <p className="mt-4 text-ink-2">
          {closed
            ? `Already registered? You can send proof until your deadline, and no later than ${formatDay(detail.lastProofDeadline)}.`
            : event.isExclusive
              ? "This was a one-time run, and its medal was made only once."
              : "This run has ended. Other runs are open now."}
        </p>
      }
    >
      <div className="flex flex-wrap gap-3">
        {closed ? <Button href="/dashboard">Open my dashboard</Button> : null}
        <Button href="/events?status=ongoing" variant={closed ? "outline" : "primary"}>
          See open events
        </Button>
      </div>
    </TakePartShell>
  );
}

function TakePartShell({ id, title, aside, children }: { id: string; title: string; aside: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="my-16 grid scroll-mt-4 gap-10 rounded-panel bg-mist p-6 md:p-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-16" aria-labelledby={`${id}-title`}>
      <div>
        <SectionTitle id={`${id}-title`}>{title}</SectionTitle>
        {aside}
      </div>
      <div className="self-center">{children}</div>
    </section>
  );
}

function Point({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <Icon name="check" size={18} strokeWidth={2.2} className="mt-1 text-mint-dark" />
      <span>{children}</span>
    </li>
  );
}

function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-[34px] leading-10 tracking-[-1px] md:text-h2">
      {children}
    </h2>
  );
}
