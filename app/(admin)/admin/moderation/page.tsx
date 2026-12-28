import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { moderate } from "@/app/(admin)/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { galleryUrl, privateLink } from "@/lib/storage";

export const metadata: Metadata = { title: "Reviews and gallery" };

const STATUSES = ["pending", "approved", "hidden"] as const;

export default function ModerationPage({ searchParams }: PageProps<"/admin/moderation">) {
  return (
    <>
      <PageTitle title="Reviews and gallery">Nothing shows on the site until you approve it.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Queue({ searchParams }: Pick<PageProps<"/admin/moderation">, "searchParams">) {
  await requireRole(["admin", "reviewer"], "/admin/moderation");
  const { show } = await searchParams;
  const status = STATUSES.find((s) => s === show) ?? "pending";
  const db = await getDb();
  const [reviews, photos] = await Promise.all([
    db
      .select({ review: schema.reviews, name: schema.profiles.fullName, title: schema.events.title })
      .from(schema.reviews)
      .innerJoin(schema.profiles, eq(schema.profiles.userId, schema.reviews.userId))
      .innerJoin(schema.registrations, eq(schema.registrations.id, schema.reviews.registrationId))
      .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
      .where(eq(schema.reviews.status, status))
      .orderBy(desc(schema.reviews.createdAt))
      .limit(60),
    db
      .select({ photo: schema.galleryPhotos, name: schema.profiles.fullName })
      .from(schema.galleryPhotos)
      .innerJoin(schema.profiles, eq(schema.profiles.userId, schema.galleryPhotos.userId))
      .where(eq(schema.galleryPhotos.status, status))
      .orderBy(desc(schema.galleryPhotos.createdAt))
      .limit(60),
  ]);
  // Until they are approved, files sit in private storage.
  const paths = [...photos.map((p) => p.photo.filePath), ...reviews.map((r) => r.review.photoUrl)].filter((p): p is string => Boolean(p));
  const links = new Map(await Promise.all(paths.map(async (p) => [p, status === "approved" ? galleryUrl(p) : await privateLink(p)] as const)));
  const picture = (path: string, alt: string) => {
    const src = links.get(path);
    // eslint-disable-next-line @next/next/no-img-element -- moderation needs the real file, and private links can't be cached
    return src ? <img src={src} alt={alt} className="aspect-square w-full max-w-[320px] rounded-input object-cover" /> : <p className="text-error-ink">The file is missing.</p>;
  };
  const buttons = (kind: "review" | "photo", id: string) => (
    <div className="mt-4 flex flex-wrap gap-3">
      {status !== "approved" ? <AdminForm action={moderate.bind(null, kind, id, "approved")} submit="Approve" /> : null}
      {status !== "hidden" ? <AdminForm action={moderate.bind(null, kind, id, "hidden")} submit="Hide" variant="outline" /> : null}
    </div>
  );
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Status" className="flex gap-2.5">
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/moderation?show=${s}`} aria-current={s === status ? "page" : undefined} className={cn("inline-flex h-[38px] items-center rounded-full px-4 text-[14px]", s === status ? "bg-pastel font-semibold" : "border border-line bg-white font-medium text-ink-2 hover:text-ink")}>
            {s === "pending" ? "Waiting" : s === "approved" ? "Approved" : "Hidden"}
          </Link>
        ))}
      </nav>
      <Panel title="Reviews">
        {reviews.length === 0 ? <p className="text-ink-2">None.</p> : null}
        <ul className="flex flex-col divide-y divide-line">
          {reviews.map(({ review, name, title }) => (
            <li key={review.id} className="py-4">
              <p className="font-semibold">
                {review.stars} of 5, {name}
              </p>
              <p className="text-[14px] text-ink-2">{title}</p>
              <p className="mt-2 whitespace-pre-line">{review.text}</p>
              {review.photoUrl ? <div className="mt-3">{picture(review.photoUrl, "Photo sent with the review")}</div> : null}
              {buttons("review", review.id)}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Photos">
        {photos.length === 0 ? <p className="text-ink-2">None.</p> : null}
        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map(({ photo, name }) => (
            <li key={photo.id}>
              {picture(photo.filePath, photo.caption ?? "Photo")}
              <p className="mt-2 text-[14px] font-semibold">{name}</p>
              <p className="text-[14px] text-ink-2">{photo.caption}</p>
              {buttons("photo", photo.id)}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
