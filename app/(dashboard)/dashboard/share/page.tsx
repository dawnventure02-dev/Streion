import type { Metadata } from "next";
import { Suspense } from "react";
import { PhotoForm, ReviewForm, TakeDown } from "@/components/community/ShareForms";
import { Stars } from "@/components/community/Stars";
import { Empty, PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadShared } from "@/lib/community/service";
import { loadRuns } from "@/lib/dashboard/data";
import { isFinished } from "@/lib/dashboard/rules";
import { galleryUrl, privateLink, uploadsEnabled } from "@/lib/storage";

export const metadata: Metadata = { title: "Reviews and photos", robots: { index: false } };

export default function SharePage() {
  return (
    <>
      <PageTitle title="Reviews and photos">Tell other runners how it went, and show us your medal.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Share />
      </Suspense>
    </>
  );
}

const STATUS = {
  pending: { tone: "review", label: "Being checked" },
  approved: { tone: "approved", label: "Public" },
  hidden: { tone: "sample", label: "Not shown" },
} as const;

async function Share() {
  const user = await requireUser("/dashboard/share");
  const db = await getDb();
  const [runs, shared] = await Promise.all([loadRuns(db, user.id), loadShared(db, user.id)]);
  const finished = runs.filter(isFinished);
  if (finished.length === 0 && shared.photos.length === 0) {
    return (
      <Empty title="Finish a run first" action={<Button href="/dashboard/runs">See my runs</Button>}>
        Reviews and photos come from finishers. This page opens when your first proof is approved.
      </Empty>
    );
  }
  const photos = await Promise.all(shared.photos.map(async (p) => ({ ...p, src: p.status === "approved" ? galleryUrl(p.filePath) : await privateLink(p.filePath) })));
  return (
    <div className="flex flex-col gap-6">
      {finished.map((run) => {
        const review = shared.reviews.find((r) => r.registrationId === run.id);
        return (
          <Panel key={run.id} title={`Review: ${run.event.title}`} action={review ? <Badge tone={STATUS[review.status].tone}>{STATUS[review.status].label}</Badge> : null}>
            {review ? (
              <div className="flex flex-col items-start gap-3">
                <Stars value={review.stars} />
                <p className="break-words whitespace-pre-line">{review.text}</p>
                <TakeDown kind="review" id={review.id} />
              </div>
            ) : (
              <ReviewForm registrationId={run.id} uploads={uploadsEnabled()} />
            )}
          </Panel>
        );
      })}
      <div id="photo" className="flex scroll-mt-6 flex-col gap-6">
        {finished.length && uploadsEnabled() ? (
          <Panel title="Share a photo">
            <PhotoForm runs={finished.map((r) => ({ eventId: r.registration.eventId, title: r.event.title }))} />
          </Panel>
        ) : null}
        {photos.length ? (
          <Panel title="Your photos">
            <ul className="grid grid-cols-2 gap-5 md:grid-cols-3">
              {photos.map((p) => (
                <li key={p.id} className="flex flex-col items-start gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a private link that lasts five minutes */}
                  {p.src ? <img src={p.src} alt={p.caption ?? "Your photo"} className="aspect-square w-full rounded-input object-cover" /> : null}
                  <span className="text-[14px] font-semibold break-words">{p.caption}</span>
                  <Badge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Badge>
                  <TakeDown kind="photo" id={p.id} />
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
      </div>
    </div>
  );
}
