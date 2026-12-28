import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { and, eq, notInArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, CheckoutForm, type SummaryLine } from "@/components/checkout/CheckoutForm";
import { CheckoutLoading, Notice } from "@/components/checkout/Notice";
import { SpecialMedal } from "@/components/medal/MedalArt";
import { Button } from "@/components/ui/Button";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { checkoutDefaults } from "@/lib/checkout-data";
import { parseChoice } from "@/lib/checkout-rules";
import { eventStatus } from "@/lib/event-status";
import { specialMedal } from "@/lib/events";
import { formatDateRange } from "@/lib/format";
import { coveringPass, loadCheckoutEvent } from "@/lib/orders/orders";
import { PASSES, type PassKind } from "@/lib/passes";
import { paymentMode } from "@/lib/payments/config";
import { ACTIVITY_NAMES } from "@/lib/registration";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

type Props = PageProps<"/checkout/[eventSlug]">;

/** Checkout for one run (design 09). Coupons and bundles in the design are left out: neither exists yet. */
export default function CheckoutPage(props: Props) {
  return (
    <>
      <h1 className="mb-8 text-[44px] leading-[52px] tracking-[-1.2px]">Checkout</h1>
      <Suspense fallback={<CheckoutLoading />}>
        <Checkout {...props} />
      </Suspense>
    </>
  );
}

async function Checkout({ params, searchParams }: Props) {
  const [{ eventSlug }, query] = await Promise.all([params, searchParams]);
  const choices = Object.fromEntries(["distance", "activity", "tshirt"].flatMap((k) => (typeof query[k] === "string" ? [[k, query[k]]] : [])));
  const user = await requireUser(`/checkout/${eventSlug}?${new URLSearchParams(choices)}`);

  const db = await getDb();
  const found = await loadCheckoutEvent(db, eventSlug);
  if (!found) notFound();
  const { event, region, entry, tshirt } = found;
  const back = `/events/${event.slug}`;
  if (eventStatus(event) !== "open" || !entry) {
    return (
      <Notice icon="calendar" title="This run isn’t open for registration" actions={<Button href={back}>Back to the run</Button>}>
        <p>Its page shows when registrations open or closed.</p>
      </Notice>
    );
  }
  const choice = parseChoice((n) => choices[n] ?? "", { ...event, hasTshirt: Boolean(tshirt) });
  if (!choice) {
    return (
      <Notice icon="route" title="Choose your distance first" actions={<Button href={`${back}#register`}>Choose on the event page</Button>}>
        <p>We need your distance and how you’ll move before checkout.</p>
      </Notice>
    );
  }
  if (paymentMode() === "off") {
    return (
      <Notice icon="card" title="Payments open soon" actions={<Button href={back}>Back to the run</Button>}>
        <p>We’re still setting up payments, so you can’t register just yet. Nothing has been charged.</p>
      </Notice>
    );
  }

  const [pass, defaults, already] = await Promise.all([
    coveringPass(db, user.id, found),
    checkoutDefaults(user),
    db
      .select({ id: schema.registrations.id })
      .from(schema.registrations)
      .where(and(eq(schema.registrations.userId, user.id), eq(schema.registrations.eventId, event.id), notInArray(schema.registrations.status, ["pending_payment", "expired", "rejected"]))),
  ]);
  const name = region?.name ?? event.title;
  const lines: SummaryLine[] = [
    { label: `${name}, ${choice.distanceKm} km ${ACTIVITY_NAMES[choice.activity]?.toLowerCase()}`, note: pass ? `Covered by your ${PASSES[pass.kind as PassKind].name}` : undefined, pricePaise: pass ? 0 : entry.pricePaise },
    ...(choice.tshirt && tshirt ? [{ label: `${name} t-shirt`, pricePaise: tshirt.pricePaise }] : []),
  ];

  return (
    <CheckoutForm
      target={{ kind: "run", slug: event.slug, choice: choices }}
      initial={defaults.values}
      lines={lines}
      needs={{ bib: true, tshirt: choice.tshirt, adult: defaults.needsAdult }}
      shippingNote="Free shipping in India. We send your medal after your proof is approved."
      yourOrder={
        <Card
          step="done"
          title="Your run"
          action={
            <Link href={`${back}#register`} className="text-[15px] font-semibold text-link underline">
              Edit
            </Link>
          }
        >
          <div className="flex items-center gap-5">
            <div className="relative grid h-[100px] w-[110px] shrink-0 place-items-center rounded-input" style={{ backgroundColor: region?.tint ?? specialMedal(event.slug).tint }}>
              {region ? <Image src={region.medalFrontUrl} alt="" fill sizes="110px" className="object-contain p-2" /> : <SpecialMedal slug={event.slug} title={event.title} className="h-[84px] w-[68px]" />}
            </div>
            <div className="min-w-0">
              <p className="font-heading text-h4">{event.title}</p>
              {region ? <p className="text-[14px] text-ink-2">{region.name}</p> : null}
              <ul className="mt-2 flex flex-wrap gap-2 text-[13px] font-bold">
                {[`${choice.distanceKm} km`, ACTIVITY_NAMES[choice.activity], formatDateRange(event.runWindowStart, event.runWindowEnd)].map((t) => (
                  <li key={t} className="rounded-full bg-pastel px-4 py-1.5">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {already.length ? <p className="mt-5 rounded-input bg-peach-light px-4 py-3 text-[14px] leading-5 text-rust">You’re already registered for this run. This adds a second registration.</p> : null}
        </Card>
      }
    />
  );
}
