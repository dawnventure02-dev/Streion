import type { Metadata } from "next";
import { Board } from "@/components/board/Board";
import { PageIntro } from "@/components/layout/PageIntro";
import { Button } from "@/components/ui/Button";
import { REGIONS } from "@/lib/regions";

export const metadata: Metadata = { title: "About us", description: "Why Streion turned the map of India into eight runs and eight medals." };

export default function AboutPage() {
  return (
    <PageIntro eyebrow="About us" title="A run is a good way to meet a place" intro="Streion makes virtual runs about India: its food, crafts, festivals and landscapes, one region at a time.">
      <div className="mt-14 grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex max-w-[640px] flex-col gap-10 text-[17px] leading-7 text-ink-2">
          <section>
            <h2 className="text-[26px] leading-8 text-ink">Eight pieces of one map</h2>
            <p className="mt-3">Our collection, Sunrise to Starlight, splits India into eight regions. Each has its own run and its own metal medal, cut along the region’s real borders. Finish all eight and the pieces lock together on one board.</p>
          </section>
          <section>
            <h2 className="text-[26px] leading-8 text-ink">Stories you can hold</h2>
            <p className="mt-3">Every medal carries details from its region: a dish, a craft, a landmark. As a registered runner you also get postcards from places along the route.</p>
          </section>
          <section>
            <h2 className="text-[26px] leading-8 text-ink">For every pace</h2>
            <p className="mt-3">There is no start line and no crowd. Run or walk, outside or on a treadmill, in one go or over several days. People, not software, check every proof.</p>
          </section>
          <div className="flex flex-wrap gap-3">
            <Button href="/collection">See the collection</Button>
            <Button href="/how-it-works" variant="outline">
              How it works
            </Button>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[400px] overflow-hidden rounded-md">
          <Board collected={REGIONS.map((r) => r.number)} />
        </div>
      </div>
    </PageIntro>
  );
}
