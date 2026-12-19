"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { formatRupees } from "@/lib/format";
import { ACTIVITY_NAMES, checkoutHref, defaultDistance, DISTANCE_NAMES, totalPaise, type EntryPrices } from "@/lib/registration";

const option =
  "relative flex cursor-pointer rounded-input border-[1.2px] border-line bg-white transition-colors hover:border-ink-3 " +
  "has-checked:border-ink has-checked:bg-pastel has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link";

/**
 * Choose distance, activity and add-ons, then go to checkout. The only place on the public site that
 * shows a price. Rendered for open events only; the page passes prices in from a server-only query.
 */
export function RegisterSection({
  slug,
  distancesKm,
  activities,
  prices,
  tshirtLabel,
}: {
  slug: string;
  distancesKm: number[];
  activities: string[];
  prices: EntryPrices;
  tshirtLabel: string;
}) {
  const distances = [...distancesKm].sort((a, b) => a - b);
  const [distanceKm, setDistanceKm] = useState(() => defaultDistance(distancesKm));
  const [activity, setActivity] = useState(activities[0]);
  const [tshirt, setTshirt] = useState(false);
  const total = formatRupees(totalPaise(prices, { tshirt }));

  return (
    <div className="flex flex-col gap-7">
      <fieldset>
        <legend className="text-label">Choose your distance</legend>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {distances.map((km) => (
            <label key={km} className={`${option} flex-col px-4 py-3`}>
              <input type="radio" name="distance" value={km} checked={km === distanceKm} onChange={() => setDistanceKm(km)} className="sr-only" />
              <span className="font-heading text-h4">{km} km</span>
              {DISTANCE_NAMES[km] ? <span className="text-[13px] leading-[18px] text-ink-2">{DISTANCE_NAMES[km]}</span> : null}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-label">How will you move?</legend>
        <div className="mt-3 flex flex-wrap gap-3">
          {activities.map((a) => (
            <label key={a} className={`${option} items-center gap-2 px-5 py-2.5 text-[15px] font-semibold`}>
              <input type="radio" name="activity" value={a} checked={a === activity} onChange={() => setActivity(a)} className="sr-only" />
              <Icon name={(a === "cycle" ? "bike" : a) as IconName} size={18} strokeWidth={2} />
              {ACTIVITY_NAMES[a] ?? a}
            </label>
          ))}
        </div>
      </fieldset>

      {prices.tshirtPaise !== null ? (
        <label className={`${option} items-center gap-3 px-5 py-4`}>
          <input type="checkbox" checked={tshirt} onChange={(e) => setTshirt(e.target.checked)} className="size-5 accent-ink" />
          <Icon name="tee" size={22} />
          <span className="flex-1 font-medium">{tshirtLabel}</span>
          <span className="font-bold">+ {formatRupees(prices.tshirtPaise)}</span>
        </label>
      ) : null}

      <div className="border-t border-line pt-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <p className="font-heading text-[40px] leading-[48px] font-bold tracking-[-1px]" aria-live="polite">
            <span className="sr-only">Total: </span>
            {total}
          </p>
          <p className="max-w-[300px] text-[14px] leading-5 text-ink-2">Including GST and free shipping across India.</p>
        </div>
        <Button href={checkoutHref(slug, { distanceKm, activity, tshirt })} prefetch={false} size="lg" className="mt-5 w-full">
          Register for {total}
        </Button>
        <p className="mt-4 text-[14px] leading-5 text-ink-2">
          All registrations are final: no returns or refunds.{" "}
          <Link href="/terms#refunds" className="rounded-sm text-link underline">
            Read the Terms
          </Link>
        </p>
      </div>
    </div>
  );
}
