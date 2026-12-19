import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, SelectField } from "@/components/ui/Field";
import { FilterChips } from "@/components/ui/FilterChips";
import { Emblem, Icon } from "@/components/ui/Icon";
import { iconPaths, type IconName } from "@/components/ui/icon-paths";
import { REGIONS, medalBack, medalFront } from "@/lib/regions";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
};

/* Content of design 00, "Web design system". Values here are for display; the tokens live in app/globals.css. */

const COLOURS = [
  { name: "Ink", hex: "#13203B", use: "Text, primary buttons, dark sections" },
  { name: "Ink 2", hex: "#4A5874", use: "Secondary text" },
  { name: "Pastel blue", hex: "#B8DBF7", use: "Highlights, selected states" },
  { name: "Pastel blue deep", hex: "#7FB4E3", use: "Progress bars, dashed outlines" },
  { name: "Mist", hex: "#E8F3FD", use: "Section bands, inputs on tint", outlined: true },
  { name: "Background", hex: "#F6F9FC", use: "Page background", outlined: true },
  { name: "Line", hex: "#DCE4EE", use: "Borders and dividers" },
  { name: "Link blue", hex: "#2C5FA8", use: "Text links, focus" },
  { name: "Peach", hex: "#FFC8AA", use: "Sun, limited badges" },
  { name: "Medal gold", hex: "#C99A3D", use: "Medal rims only" },
];

const TYPE_SCALE = [
  { label: "Display", className: "font-heading text-display", sample: "Run where you are.", spec: "76 / 84, Bricolage Bold, −2.5" },
  { label: "H1", className: "font-heading text-h1", sample: "Pick a region. Run it anywhere.", spec: "56 / 64, Bricolage Bold, −1.8" },
  { label: "H2", className: "font-heading text-h2", sample: "How a Streion run works", spec: "44 / 50, Bricolage Bold, −1" },
  { label: "H3", className: "font-heading text-h3", sample: "From the White Rann to the Gateway", spec: "26 / 32, Bricolage Bold" },
  { label: "H4", className: "font-heading text-h4", sample: "Medal delivery", spec: "20 / 28, Bricolage Bold" },
  { label: "Body large", className: "text-body-lg", sample: "Eight regional runs, each with its own metal medal.", spec: "20 / 31, DM Sans Regular" },
  { label: "Body", className: "text-body", sample: "Submit your proof within 30 days and we send your medal home.", spec: "16 / 26, DM Sans Regular" },
  { label: "Label", className: "text-label", sample: "Choose your distance", spec: "16 / 22, DM Sans Bold" },
  { label: "Small", className: "text-small", sample: "Free shipping across India", spec: "14 / 20, DM Sans Medium" },
  { label: "Caption", className: "text-caption", sample: "Concept artwork. Final medals may differ slightly.", spec: "13 / 18, DM Sans Regular" },
];

const BADGES: { tone: BadgeTone; label: string }[] = [
  { tone: "open", label: "Open now" },
  { tone: "limited", label: "Limited" },
  { tone: "soon", label: "Coming soon" },
  { tone: "date", label: "Opens Feb 2027" },
  { tone: "review", label: "In review" },
  { tone: "approved", label: "Approved" },
  { tone: "attention", label: "Needs a clearer photo" },
  { tone: "count", label: "4 of 8" },
  { tone: "sample", label: "Sample" },
];

const STATES = [
  { value: "maharashtra", label: "Maharashtra" },
  { value: "gujarat", label: "Gujarat" },
  { value: "karnataka", label: "Karnataka" },
  { value: "kerala", label: "Kerala" },
  { value: "west-bengal", label: "West Bengal" },
];

const SPACING = [4, 8, 12, 16, 24, 32, 48, 64, 96, 120];

const RADII = [
  { label: "Inputs 14", className: "rounded-input" },
  { label: "Cards 20 to 22", className: "rounded-card" },
  { label: "Panels 26 to 32", className: "rounded-panel" },
  { label: "Pills", className: "rounded-full" },
];

export default function StyleguidePage() {
  const iconNames = Object.keys(iconPaths) as IconName[];
  return (
    <main className="flex-1">
      {/* Cover */}
      <div className="relative overflow-hidden bg-[linear-gradient(180deg,#CFE6FA_0%,#F6F9FC_420px)]">
        <div aria-hidden className="absolute top-2.5 right-[100px] hidden size-[280px] rounded-full bg-peach/50 lg:block" />
        <div className="relative mx-auto max-w-content px-5 pt-[72px] pb-24 xl:px-0">
          <Logo />
          <h1 className="mt-12 font-heading text-[44px] leading-[1.05] font-bold tracking-[-1.4px] md:text-[64px] md:tracking-[-2px]">
            Web design system
          </h1>
          <p className="mt-4 text-[18px] leading-7 text-ink-2">
            Tokens, components and patterns for the {SITE.name} website. December 2026, v0.1
          </p>
          <ul className="mt-12 flex flex-wrap gap-3">
            {["Pastel blue marks highlights, progress and what you’ve chosen", "Navy ink carries text and actions", "Each region owns one enamel colour"].map(
              (rule) => (
                <li key={rule} className="rounded-full border border-line bg-white px-5 py-3 text-[14px] leading-5 font-semibold">
                  {rule}
                </li>
              ),
            )}
          </ul>
        </div>
      </div>

      <div className="mx-auto max-w-content px-5 xl:px-0">
        <Section title="Colour" intro="Pastel blue is the highlight. Use it for selection, progress, highlights and soft section bands.">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-5">
            {COLOURS.map((c) => (
              <li key={c.name}>
                <div
                  className={`h-[110px] rounded-[18px] ${c.outlined ? "border border-line" : ""}`}
                  style={{ backgroundColor: c.hex }}
                />
                <p className="mt-4 text-[15px] leading-5 font-bold">{c.name}</p>
                <p className="mt-1 text-[13px] leading-4 font-medium text-ink-2">{c.hex}</p>
                <p className="mt-1 text-[12px] leading-4 text-ink-2">{c.use}</p>
              </li>
            ))}
          </ul>
          <SubLabel className="mt-12">Region enamel colours, with their tints for card backgrounds</SubLabel>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {REGIONS.map((r) => (
              <li key={r.slug}>
                <div className="grid h-20 place-items-center rounded-2xl" style={{ backgroundColor: r.tint }}>
                  <div className="h-12 w-[104px] max-w-[80%] rounded-xl" style={{ backgroundColor: r.color }} />
                </div>
                <p className="mt-3 text-[14px] leading-5 font-bold">
                  {r.number}. {r.name}
                </p>
                <p className="text-[11px] leading-4 text-ink-2">
                  {r.color} {r.tint}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Typography" intro="Bricolage Grotesque Bold for headings, DM Sans for everything else. Both are free on Google Fonts.">
          <dl className="flex flex-col">
            {TYPE_SCALE.map((t) => (
              <div key={t.label} className="grid gap-2 py-3 md:grid-cols-[180px_1fr_auto] md:items-center md:gap-6">
                <dt className="text-[14px] font-semibold text-ink-2">{t.label}</dt>
                <dd className={t.className}>{t.sample}</dd>
                <dd className="text-[13px] text-ink-2 md:text-right">{t.spec}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Buttons" intro="Pill shaped. One primary action per view. Labels say exactly what happens.">
          <SubLabel>Variants</SubLabel>
          <Row>
            <Button>Join this run</Button>
            <Button variant="secondary">Select</Button>
            <Button variant="outline">Notify me</Button>
            <Button variant="offer">Limited offer</Button>
            <Button variant="ghost">Log in</Button>
            <Button disabled>Sold out</Button>
            <div className="rounded-[18px] bg-ink px-4 py-2">
              <Button variant="inverse">See all eight</Button>
            </div>
          </Row>
          <SubLabel className="mt-10">Sizes and icons</SubLabel>
          <Row>
            <Button size="sm">Size sm</Button>
            <Button size="md">Size md</Button>
            <Button size="lg">Size lg</Button>
            <Button variant="secondary" icon="upload">
              Upload proof
            </Button>
            <Button icon="sync">Sync now</Button>
          </Row>
          <SubLabel className="mt-10">States</SubLabel>
          <Row className="items-start">
            <State label="Default">
              <Button>Join a run</Button>
            </State>
            <State label="Hover">
              <Button className="bg-ink-hover!">Join a run</Button>
            </State>
            <State label="Focus">
              <Button className="outline-3 outline-offset-2 outline-link">Join a run</Button>
            </State>
            <State label="Disabled">
              <Button disabled>Join a run</Button>
            </State>
          </Row>
        </Section>

        <Section title="Chips and badges">
          <SubLabel>Filter chips: selected uses pastel blue. Try them.</SubLabel>
          <div className="flex flex-col gap-4">
            <FilterChips
              label="Event status"
              mode="single"
              allValue="all"
              defaultValue={["all"]}
              options={[
                { value: "all", label: "All events" },
                { value: "ongoing", label: "Ongoing" },
                { value: "upcoming", label: "Upcoming" },
                { value: "past", label: "Past" },
                { value: "exclusive", label: "Exclusive" },
              ]}
            />
            <FilterChips
              label="Activity and distance"
              mode="multi"
              defaultValue={["run"]}
              options={[
                { value: "run", label: "Run", icon: "run" },
                { value: "walk", label: "Walk", icon: "walk" },
                { value: "5", label: "5 km" },
                { value: "10", label: "10 km" },
                { value: "21", label: "21 km" },
              ]}
            />
          </div>
          <SubLabel className="mt-10">Status badges</SubLabel>
          <Row className="gap-3">
            {BADGES.map((b) => (
              <Badge key={b.label} tone={b.tone}>
                {b.label}
              </Badge>
            ))}
          </Row>
        </Section>

        <Section title="Form fields" intro="Labels above fields. Errors say what went wrong and how to fix it.">
          <div className="grid gap-x-11 gap-y-6 md:grid-cols-3">
            <Field label="Default" icon="mail" type="email" placeholder="you@example.com" />
            <Field label="Focus" icon="mail" type="email" placeholder="you@example.com" forceFocus />
            <Field label="Error" icon="lock" type="text" defaultValue="wrongpass" error="That password doesn’t match this account." />
            <Field label="Filled" icon="user" defaultValue="Aarav Sharma" />
            <Field label="Search" icon="search" type="search" placeholder="Search by region, state or dish" />
            <SelectField label="Select" options={STATES} defaultValue="maharashtra" />
          </div>
        </Section>

        <Section title="Icons" intro="24 px grid, 1.75 px rounded stroke. Colour follows the text next to it.">
          <ul className="grid grid-cols-4 gap-4 sm:grid-cols-6 lg:grid-cols-12">
            {iconNames.map((name) => (
              <li key={name} className="flex flex-col items-center gap-2">
                <div className="grid h-16 w-full place-items-center rounded-input border border-line bg-white">
                  <Icon name={name} />
                </div>
                <span className="text-[11px] font-medium text-ink-2">{name}</span>
              </li>
            ))}
          </ul>
          <SubLabel className="mt-10">Small emblems, for icons and festival specials</SubLabel>
          <ul className="grid grid-cols-4 gap-4 lg:grid-cols-8">
            {REGIONS.map((r) => (
              <li key={r.slug} className="grid h-[84px] place-items-center rounded-input" style={{ backgroundColor: r.color }}>
                <Emblem name={r.emblem} />
                <span className="sr-only">{r.name}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Medals" intro="The Sunrise to Starlight set, front and back. Swap in product photos once the medals are made.">
          <SubLabel>Fronts</SubLabel>
          <MedalGrid side="front" />
          <SubLabel className="mt-10">Backs, with ribbon and roundel</SubLabel>
          <MedalGrid side="back" />
        </Section>

        <Section title="The board, cards and lists">
          <p className="rounded-card border-2 border-dashed border-pastel-deep bg-white px-6 py-8 text-ink-2">
            The board, the progress card, and the event, review and FAQ cards arrive with their components in Step 3 (Board,
            ProgressCard, EventCard, ReviewCard, FaqItem). Event cards never show a price.
          </p>
        </Section>

        <Section title="Spacing and radius" intro="An 8 px rhythm. Bigger containers get rounder corners.">
          <div className="flex flex-col gap-12 lg:flex-row lg:items-end lg:justify-between">
            <ul className="flex flex-wrap items-end gap-x-6 gap-y-4">
              {SPACING.map((s) => (
                <li key={s} className="flex flex-col items-center gap-2">
                  <div className="bg-pastel" style={{ width: s, height: s }} />
                  <span className="text-[12px] font-semibold text-ink-2">{s}</span>
                </li>
              ))}
            </ul>
            <ul className="flex flex-wrap gap-7">
              {RADII.map((r) => (
                <li key={r.label} className="flex flex-col items-center gap-2">
                  <div className={`size-20 border-[1.4px] border-ink-2 bg-white ${r.className}`} />
                  <span className="text-[12px] font-semibold text-ink-2">{r.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </Section>

        <Section title="Header and footer" last />
      </div>

      <Header announcement={SITE.sampleAnnouncement} />
      <div className="h-10 bg-bg" />
      <Footer />
    </main>
  );
}

function Section({ title, intro, last, children }: { title: string; intro?: string; last?: boolean; children?: ReactNode }) {
  return (
    <section className={`border-t border-line pt-14 ${last ? "pb-10" : "pb-16"}`} aria-labelledby={slug(title)}>
      <h2 id={slug(title)} className="text-section">
        {title}
      </h2>
      {intro ? <p className="mt-2 text-ink-2">{intro}</p> : null}
      {children ? <div className="mt-8">{children}</div> : null}
    </section>
  );
}

function SubLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mb-4 text-[13px] font-semibold text-ink-2 ${className}`}>{children}</p>;
}

function Row({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-wrap items-center gap-4 ${className}`}>{children}</div>;
}

function State({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 pr-4">
      {children}
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
    </div>
  );
}

function MedalGrid({ side }: { side: "front" | "back" }) {
  return (
    <ul className="grid grid-cols-2 gap-6 md:grid-cols-4">
      {REGIONS.map((r) => (
        <li key={r.slug} className="flex aspect-[282/276] flex-col items-center rounded-[20px] px-6 pt-6 pb-4" style={{ backgroundColor: r.tint }}>
          <div className="relative w-full flex-1">
            <Image
              src={side === "front" ? medalFront(r.number) : medalBack(r.number)}
              alt={`${r.name} medal, ${side}`}
              fill
              sizes="(min-width: 768px) 234px, 40vw"
              className="object-contain"
            />
          </div>
          <p className="mt-3 text-[14px] font-bold">
            {r.number}. {r.name}
          </p>
        </li>
      ))}
    </ul>
  );
}

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
