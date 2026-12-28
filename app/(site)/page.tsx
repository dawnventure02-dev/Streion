import Image from "next/image";
import type { ReactNode } from "react";
import { Board } from "@/components/board/Board";
import { ProgressCard } from "@/components/board/ProgressCard";
import { ReviewCard } from "@/components/community/ReviewCard";
import { EventCard } from "@/components/events/EventCard";
import { WhatsOn } from "@/components/events/WhatsOn";
import { NotifyBand } from "@/components/home/NotifyBand";
import { Button } from "@/components/ui/Button";
import { FaqItem } from "@/components/ui/FaqItem";
import { Highlight } from "@/components/ui/Highlight";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { byStatusThenDate } from "@/lib/events";
import { REVIEWS_NEEDED } from "@/lib/community/rules";
import { getFaq, getPhotos, getPublicEvents, getRegions, getReviews } from "@/lib/queries";
import { SITE } from "@/lib/site";

/** The sample board in the hero: the two regions open at launch. */
const SAMPLE_BOARD = [1, 4];

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "pin", title: "Pick a region", text: "Choose one of eight regions and a distance: 5, 10, 21 or 42 km." },
  { icon: "run", title: "Move your way", text: "Run or walk anywhere, in one go or over several days." },
  { icon: "upload", title: "Send your proof", text: "Share a Strava link, or upload a screenshot of your activity." },
  { icon: "postcard", title: "Read your postcards", text: "Each run opens postcards about places on its route." },
  { icon: "medal", title: "Get your medal", text: "Once your proof is approved, the medal, e-certificate and e-bib come to you." },
];

export default async function HomePage() {
  const [events, regions, faq, reviews, photos] = await Promise.all([getPublicEvents(), getRegions(), getFaq(), getReviews(), getPhotos()]);
  const regionEvents = events.filter((e) => e.type === "region" && !e.isCatchUp).sort(byStatusThenDate);
  const west = regions.find((r) => r.slug === "west");
  const stateCount = regions.reduce((n, r) => n + r.states.length, 0);
  const featuredFaq = faq.filter((q) => q.isFeatured);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-[linear-gradient(180deg,#D7EAFB_0%,#F6F9FC_100%)]">
        <div aria-hidden className="absolute -top-10 right-[-60px] hidden size-[420px] rounded-full bg-peach/45 lg:block" />
        <div className="relative mx-auto grid max-w-content gap-12 px-5 pt-12 pb-16 lg:grid-cols-[1fr_440px] lg:items-center lg:pt-20 xl:px-0">
          <div>
            <p className="flex items-center gap-2 text-[15px] font-medium text-ink-2">
              <Icon name="pin" size={18} />
              Run or walk from anywhere in India
            </p>
            <h1 className="mt-5 font-heading text-[48px] leading-[52px] font-bold tracking-[-1.6px] md:text-display">
              Run where you are.{" "}
              <br />
              <Highlight>Collect all of India.</Highlight>
            </h1>
            <p className="mt-6 max-w-[520px] text-body-lg text-ink-2">
              Eight regional runs, each with a metal medal shaped like its part of India. Each runs around a festival,
              and the pieces lock together into one map.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button href="/events" size="lg">
                Explore the events
              </Button>
              <Button href="/how-it-works" size="lg" variant="outline">
                How it works
              </Button>
            </div>
            <ul className="mt-8 flex flex-col gap-3 text-[14px] font-medium sm:flex-row sm:flex-wrap sm:gap-6">
              {["Run or walk, at any pace", "Share a Strava link or a screenshot", "Free shipping across India"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="grid size-5 place-items-center rounded-full bg-mint text-mint-dark">
                    <Icon name="check" size={14} strokeWidth={2.4} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative mx-auto w-full max-w-[400px] pb-16 lg:max-w-none">
            <div className="ml-auto w-[88%] overflow-hidden rounded-md shadow-[0_30px_60px_-30px_rgba(19,32,59,0.6)]">
              <Board collected={SAMPLE_BOARD} />
            </div>
            <ProgressCard collected={SAMPLE_BOARD} label="Sample board" className="absolute bottom-0 left-0" />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-content px-5 xl:px-0">
        {/* Facts strip */}
        <ul className="relative -mt-6 grid grid-cols-2 gap-4 rounded-card border border-line bg-white p-5 md:grid-cols-4 md:gap-0 md:divide-x md:divide-line md:p-7">
          {[
            [8, "regions, each with its own medal"],
            [stateCount, "states and union territories covered"],
            [4, "distances in every region, from 5 to 42 km"],
            [1, "board when you finish all eight"],
          ].map(([n, text]) => (
            <li key={String(text)} className="flex items-center gap-4 md:px-6 md:first:pl-0">
              <span className="font-heading text-[40px] leading-none font-bold">{n}</span>
              <span className="text-[14px] leading-5 text-ink-2">{text}</span>
            </li>
          ))}
        </ul>

        {/* How it works */}
        <section className="py-20 text-center md:py-24" aria-labelledby="how-title">
          <h2 id="how-title" className="text-[34px] leading-10 tracking-[-1px] md:text-h2">
            How a Streion run works
          </h2>
          <p className="mt-3 text-ink-2">No start line, no crowd. Just you, your route and a medal at the end.</p>
          <ol className="relative mt-14 grid gap-8 text-left md:grid-cols-5 md:gap-6 md:text-center">
            <span aria-hidden className="absolute top-8 right-[10%] left-[10%] hidden border-t-2 border-dashed border-pastel-deep md:block" />
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative flex gap-4 md:flex-col md:items-center">
                <span className="relative grid size-16 shrink-0 place-items-center rounded-full bg-pastel text-ink">
                  <Icon name={s.icon} size={26} />
                  <span className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-ink text-[12px] font-bold text-white">
                    {i + 1}
                  </span>
                </span>
                <span>
                  <span className="block font-heading text-h4">{s.title}</span>
                  <span className="mt-1 block text-[14px] leading-5 text-ink-2 md:mx-auto md:max-w-[200px]">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Sunrise to Starlight */}
      <section className="bg-mist/60 py-20 md:py-24" aria-labelledby="collection-title">
        <div className="mx-auto max-w-content px-5 xl:px-0">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 id="collection-title" className="text-[34px] leading-10 tracking-[-1px] md:text-h2">
                Sunrise to <Highlight>Starlight</Highlight>
              </h2>
              <p className="mt-3 max-w-[560px] text-ink-2">
                Eight regions, eight medals, one map of India. A new region opens every few weeks, so start with
                whichever is open.
              </p>
            </div>
            <Button href="/events" variant="outline" size="sm" className="self-start md:self-auto">
              See all events
            </Button>
          </div>
          <ul className="-mx-5 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-4">
            {regionEvents.map((e) => (
              <li key={e.slug} className="w-[280px] shrink-0 snap-start md:w-auto">
                <EventCard event={e} className="h-full" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Medal story */}
      {west ? (
        <section className="bg-ink py-20 text-white md:py-24" aria-labelledby="story-title">
          <div className="mx-auto grid max-w-content items-center gap-12 px-5 lg:grid-cols-2 xl:px-0">
            <div className="relative mx-auto aspect-square w-full max-w-[520px]">
              <div aria-hidden className="absolute inset-[6%] rounded-full bg-[#1E2E52]" />
              <figure className="absolute top-0 left-0 w-[70%]">
                <Image src={west.medalFrontUrl} alt={`${west.name} medal, front`} width={504} height={451} className="h-auto w-full drop-shadow-xl" />
                <figcaption className="mt-1 text-center text-[13px] text-night-ink">Front</figcaption>
              </figure>
              <figure className="absolute right-0 bottom-0 w-[44%]">
                <Image src={west.medalBackUrl} alt={`${west.name} medal, back`} width={504} height={451} className="h-auto w-full drop-shadow-xl" />
                <figcaption className="mt-1 text-center text-[13px] text-night-ink">Back</figcaption>
              </figure>
            </div>
            <div>
              <h2 id="story-title" className="text-[34px] leading-10 tracking-[-1px] text-white md:text-h2">
                Every piece tells its region’s story
              </h2>
              <p className="mt-4 max-w-[520px] text-night-ink">
                Take the {west.name} medal: “{west.tagline}”. Every detail is chosen so it reads like a postcard from home.
              </p>
              <ul className="mt-8 flex flex-col gap-5">
                {[
                  ["Its shape", "Cut along the region’s real borders, so it locks into the map."],
                  ["On the front", `${west.frontText}.`],
                  ["Two dishes", `${west.dishes.join(" and ")} in the enamel roundel on the back.`],
                  ["The back", `${west.backPattern}, the region’s states and Stage ${west.number} of 8.`],
                ].map(([title, text]) => (
                  <li key={title} className="flex gap-4">
                    <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-pastel" />
                    <span>
                      <span className="block font-semibold">{title}</span>
                      <span className="block text-[15px] text-night-ink">{text}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <Button href="/collection" variant="inverse" className="mt-9">
                See all eight medals
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      <div className="mx-auto max-w-content px-5 xl:px-0">
        {/* What's on */}
        <Section id="whats-on" title="What’s on" intro="Region runs, festival specials and one-time exclusives.">
          <WhatsOn events={events} />
        </Section>

        {/* Reviews preview */}
        <Section
          id="reviews"
          title="What finishers say"
          action={
            <Button href="/reviews" variant="outline" size="sm">
              Read all reviews
            </Button>
          }
        >
          {reviews.length >= REVIEWS_NEEDED ? (
            <div className="grid items-start gap-6 md:grid-cols-3">
              {reviews.slice(0, 3).map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
            </div>
          ) : (
            <EmptyState icon="star" text="Reviews open once the first finishers have their medals. Only verified finishers can review." />
          )}
        </Section>

        {/* Gallery preview */}
        <Section
          id="community"
          title="From the community"
          intro={`Tag ${SITE.hashtag} to see your run here.`}
          action={
            <Button href="/gallery" variant="outline" size="sm">
              Open the gallery
            </Button>
          }
        >
          {photos.length ? (
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {photos.slice(0, 4).map((p) => (
                <li key={p.id}>
                  <Image src={p.src} alt={p.caption} width={600} height={600} sizes="(min-width: 768px) 285px, 50vw" className="aspect-square w-full rounded-card object-cover" />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="image" text="Finishers’ photos appear here after the first runs. Share yours from the gallery once you’ve finished." />
          )}
        </Section>

        {/* FAQ preview */}
        <section className="grid gap-10 py-16 lg:grid-cols-[360px_1fr] lg:gap-16 lg:py-20" aria-labelledby="faq-title">
          <div>
            <h2 id="faq-title" className="text-[34px] leading-10 tracking-[-1px] md:text-[40px] md:leading-[46px]">
              Questions before you start
            </h2>
            <p className="mt-4 text-ink-2">Can’t find your answer? Message us and the team will get back to you.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button href="/faq">Read all FAQs</Button>
              <Button href="/contact" variant="outline">
                Contact us
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {featuredFaq.map((q, i) => (
              <FaqItem key={q.question} question={q.question} answer={q.answer} open={i === 0} />
            ))}
          </div>
        </section>

        <div className="pb-20">
          <NotifyBand />
        </div>
      </div>
    </>
  );
}

function Section({ id, title, intro, action, children }: { id: string; title: string; intro?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="py-16 lg:py-20" aria-labelledby={`${id}-title`}>
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id={`${id}-title`} className="text-[34px] leading-10 tracking-[-1px] md:text-h2">
            {title}
          </h2>
          {intro ? <p className="mt-3 text-ink-2">{intro}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-10">{children}</div>
    </section>
  );
}

function EmptyState({ icon, text }: { icon: IconName; text: string }) {
  return (
    <div className="flex items-center gap-4 rounded-card border border-dashed border-pastel-deep bg-white px-6 py-7 text-ink-2">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-mist text-ink">
        <Icon name={icon} />
      </span>
      <p>{text}</p>
    </div>
  );
}
