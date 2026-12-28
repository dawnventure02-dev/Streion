import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { setRole } from "@/app/(admin)/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { SelectField } from "@/components/ui/Field";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { loadCollected, loadRuns } from "@/lib/dashboard/data";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "User" };
type Props = PageProps<"/admin/users/[id]">;

export default function UserPage({ params }: Props) {
  return (
    <>
      <PageTitle title="User" />
      <Suspense fallback={<PageLoading />}>
        <User params={params} />
      </Suspense>
    </>
  );
}

async function User({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const me = await requireRole(["admin"], `/admin/users/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const [row] = await db.select({ profile: schema.profiles, email: authUsers.email }).from(schema.profiles).innerJoin(authUsers, eq(authUsers.id, schema.profiles.userId)).where(eq(schema.profiles.userId, id));
  if (!row) notFound();
  const [runs, medals] = await Promise.all([loadRuns(db, id), loadCollected(db, id)]);
  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <Panel title={row.profile.fullName}>
        <p className="break-all">{row.email}</p>
        <p>{row.profile.phone ?? "No phone number"}</p>
        <p className="mt-2 text-[14px] text-ink-2">
          Joined {formatDay(row.profile.createdAt)}. {medals.length} of 8 medals.
        </p>
        <p className="mt-4 text-[14px] text-ink-2">Runners download or delete their own data from Profile and data on their dashboard.</p>
      </Panel>
      {me.id !== id ? (
        <Panel title="Role" note="Reviewers check proof, reviews and photos. Admins can do everything.">
          <AdminForm action={setRole.bind(null, id)} submit="Save role" confirm="Change what this person can do?">
            <SelectField
              label="Role"
              name="role"
              defaultValue={row.profile.role}
              options={[
                { value: "runner", label: "Runner" },
                { value: "reviewer", label: "Reviewer" },
                { value: "admin", label: "Admin" },
              ]}
            />
          </AdminForm>
        </Panel>
      ) : null}
      <Panel title="Registrations">
        {runs.length === 0 ? <p className="text-ink-2">None.</p> : null}
        <ul className="flex flex-col gap-2.5 text-[15px]">
          {runs.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/registrations/${r.id}`} className="font-semibold text-link underline">
                {r.event.title}, {r.distanceKm} km
              </Link>{" "}
              <span className="text-ink-2">{r.status.replace(/_/g, " ")}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
