import Link from "next/link";
import { MedalArt } from "@/components/medal/MedalArt";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { eventAction, eventBadge, eventTiming, specialMedal, type PublicEvent } from "@/lib/events";
import { formatDistances, plural } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * Event card (design 00 "Cards and lists", design 02). Product rule: it never receives a price.
 * Where the design shows the price, the card shows when the event opens or closes instead.
 */
export function EventCard({ event, className }: { event: PublicEvent; className?: string }) {
  const tint = event.region?.tint ?? specialMedal(event.slug).tint;
  const badge = eventBadge(event);
  const action = eventAction(event);
  return (
    <article
      className={cn("group relative flex flex-col overflow-hidden rounded-card border border-line bg-white", className)}
      data-status={event.status}
    >
      <div className="relative h-[250px] shrink-0 overflow-hidden" style={{ backgroundColor: tint }}>
        <div aria-hidden className="absolute top-[85px] left-1/2 size-[293px] -translate-x-1/2 rounded-full bg-white/45" />
        <MedalArt event={event} sizes="226px" className="absolute inset-x-7 top-[18px] h-[190px]" />
        <Badge tone={badge.tone === "date" ? "dateOnColor" : badge.tone} className="absolute top-3.5 left-3.5">
          {badge.label}
        </Badge>
      </div>
      <div className="flex flex-1 flex-col px-5 pt-5 pb-3.5">
        <p className="flex items-center gap-2 text-[13px] leading-5 font-semibold text-ink-2">
          {event.region ? (
            <>
              <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-ink" style={{ backgroundColor: tint }}>
                {event.region.number} of 8
              </span>
              {event.region.name}
            </>
          ) : event.isExclusive ? (
            "Exclusive"
          ) : (
            "Festival special"
          )}
        </p>
        <h3 className="mt-2 font-heading text-[21px] leading-[26px] font-bold">
          <Link href={action.href} className="rounded-sm after:absolute after:inset-0 focus-visible:outline-offset-4">
            {event.title}
          </Link>
        </h3>
        <ul className="mt-3 flex flex-col gap-1 text-[14px] leading-5 font-medium text-ink-2">
          <li className="flex items-center gap-2">
            <Icon name="route" size={18} strokeWidth={1.8} />
            {formatDistances(event.distancesKm)}
          </li>
          {event.postcardCount > 0 ? (
            <li className="flex items-center gap-2">
              <Icon name="postcard" size={18} strokeWidth={1.8} />
              {plural(event.postcardCount, "postcard")}
            </li>
          ) : null}
        </ul>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3.5 mt-5">
          <p className="text-[13px] leading-[18px] font-semibold text-ink-2">{eventTiming(event)}</p>
          {/* The whole card is a link; the button is its visible label, so it stays out of the tab order. */}
          <Button href={action.href} size="sm" variant={action.variant} tabIndex={-1} aria-hidden className="relative z-10 shrink-0 px-4">
            {action.label}
          </Button>
        </div>
      </div>
    </article>
  );
}
