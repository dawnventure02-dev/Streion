import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchBox } from "@/components/admin/SearchBox";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { getDb } from "@/db";
import { searchRegistrations } from "@/lib/admin/search";
import { requireRole } from "@/lib/auth";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "Registrations" };

export default function RegistrationsPage({ searchParams }: PageProps<"/admin/registrations">) {
  return (
    <>
      <PageTitle title="Registrations" />
      <Suspense fallback={<PageLoading />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/admin/registrations">, "searchParams">) {
  await requireRole(["admin"], "/admin/registrations");
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const rows = await searchRegistrations(await getDb(), query);
  return (
    <>
      <SearchBox label="Name, phone, email or bib number" value={query} />
      <Panel title={query ? `Results for “${query}”` : "Latest"} note={rows.length === 50 ? "Showing the newest 50." : undefined}>
        {rows.length === 0 ? <p className="text-ink-2">Nothing found.</p> : null}
        <ul className="flex flex-col divide-y divide-line">
          {rows.map(({ registration: r, title, name, email }) => (
            <li key={r.id}>
              <Link href={`/admin/registrations/${r.id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3.5 text-[14px] hover:bg-mist">
                <span className="min-w-0 flex-1 basis-56">
                  <span className="block text-[15px] font-semibold">{name ?? "Deleted account"}</span>
                  <span className="break-all text-ink-2">{email}</span>
                </span>
                <span className="flex-1 basis-56">
                  {title}, {r.distanceKm} km
                </span>
                <span className="text-ink-2">
                  Bib {r.bibNumber ?? "none"}, {formatDay(r.createdAt)}
                </span>
                <span className="font-semibold">{r.status.replace(/_/g, " ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
