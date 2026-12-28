import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export function NotFoundMessage() {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col items-center px-5 py-24 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-pastel">
        <Icon name="map" size={34} />
      </span>
      <h1 className="mt-7 text-[40px] leading-[46px] tracking-[-1.2px]">This page is off the map</h1>
      <p className="mt-4 text-[18px] text-ink-2">The link may be old or mistyped, or the page may have moved.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button href="/events">See the events</Button>
        <Button href="/" variant="outline">
          Go to Home
        </Button>
      </div>
    </div>
  );
}
