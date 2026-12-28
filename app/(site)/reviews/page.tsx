import type { Metadata } from "next";
import { Board } from "@/components/board/Board";
import { ReviewsBrowser } from "@/components/community/ReviewsBrowser";
import { Stars, StarShape } from "@/components/community/Stars";
import { PageIntro } from "@/components/layout/PageIntro";
import { Button } from "@/components/ui/Button";
import { Highlight } from "@/components/ui/Highlight";
import { ratingSummary, REVIEWS_NEEDED } from "@/lib/community/rules";
import { plural } from "@/lib/format";
import { getReviews } from "@/lib/queries";

export const metadata: Metadata = { title: "Reviews", description: "Reviews from people who finished a Streion run and received their medal." };

export default async function ReviewsPage() {
  const reviews = await getReviews();
  const enough = reviews.length >= REVIEWS_NEEDED;
  const rating = ratingSummary(reviews.map((r) => r.stars));
  return (
    <PageIntro
      eyebrow="Reviews"
      title={
        <>
          What <Highlight>finishers</Highlight> say
        </>
      }
      intro={
        <>
          <p>Every review comes from someone who finished a run and had their proof approved. We publish them as written, good and bad.</p>
          <Button href="/dashboard/share" icon="star" className="mt-7">
            Write a review
          </Button>
        </>
      }
      aside={
        enough ? (
          <div className="flex w-full shrink-0 flex-col gap-7 rounded-panel border border-line bg-white p-7 sm:flex-row md:w-auto">
            <div>
              <p className="font-heading text-[56px] leading-none font-bold">{rating.average}</p>
              <div className="mt-3">
                <Stars value={Number(rating.average)} />
              </div>
              <p className="mt-2 text-[14px] text-ink-2">Average of {plural(rating.count, "review")}</p>
            </div>
            <ul className="flex flex-col gap-2.5 text-[14px]">
              {rating.shares.map((s) => (
                <li key={s.stars} className="flex items-center gap-2">
                  <span className="w-3 font-semibold">{s.stars}</span>
                  <StarShape on size={14} />
                  <span aria-hidden className="h-2 w-[150px] overflow-hidden rounded-full bg-mist">
                    <span className="block h-full rounded-full bg-pastel-deep" style={{ width: `${s.percent}%` }} />
                  </span>
                  <span className="w-10 text-right text-ink-2">{s.percent}%</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null
      }
    >
      {enough ? (
        <ReviewsBrowser reviews={reviews} />
      ) : (
        <section aria-labelledby="none-yet" className="mt-14 flex flex-col gap-10 rounded-panel border-2 border-dashed border-pastel-deep bg-white p-8 md:flex-row md:items-center md:p-12">
          <div className="w-[170px] shrink-0">
            <Board collected={[]} />
          </div>
          <div>
            <h2 id="none-yet" className="text-[30px] leading-9">
              No reviews yet
            </h2>
            <p className="mt-3 max-w-[520px] text-ink-2">Our first runners are on the road right now. Finish a region and your review could be the first one here.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href="/events">See open events</Button>
              <Button href="/faq" variant="outline">
                Read the FAQ
              </Button>
            </div>
          </div>
        </section>
      )}
    </PageIntro>
  );
}
