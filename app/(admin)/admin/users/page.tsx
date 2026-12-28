import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchBox } from "@/components/admin/SearchBox";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { getDb } from "@/db";
import { searchUsers } from "@/lib/admin/search";
import { requireRole } from "@/lib/auth";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <>
      <PageTitle title="Users" />
      <Suspense fallback={<PageLoading />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/admin/users">, "searchParams">) {
  await requireRole(["admin"], "/admin/users");
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const rows = await searchUsers(await getDb(), query);
  return (
    <>
      <SearchBox label="Name, phone or email" value={query} />
      <Panel title={query ? `Results for “${query}”` : "Newest accounts"}>
        {rows.length === 0 ? <p className="text-ink-2">Nothing found.</p> : null}
        <ul className="flex flex-col divide-y divide-line">
          {rows.map(({ profile, email }) => (
            <li key={profile.id}>
              <Link href={`/admin/users/${profile.userId}`} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3.5 text-[14px] hover:bg-mist">
                <span className="flex-1 basis-40 text-[15px] font-semibold">{profile.fullName}</span>
                <span className="flex-1 basis-56 break-all text-ink-2">{email}</span>
                <span className="text-ink-2">
                  {profile.role === "runner" ? "" : `${profile.role}, `}
                  {formatDay(profile.createdAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
