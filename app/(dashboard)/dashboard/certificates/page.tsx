import type { Metadata } from "next";
import { Suspense } from "react";
import { MedalTile } from "@/components/dashboard/RunParts";
import { Empty, PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadRuns } from "@/lib/dashboard/data";
import { isActive, isFinished } from "@/lib/dashboard/rules";

export const metadata: Metadata = { title: "Certificates", robots: { index: false } };

export default function CertificatesPage() {
  return (
    <>
      <PageTitle title="Certificates and e-bibs">Your e-bib is ready when you register, and your certificate when your proof is approved.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Certificates />
      </Suspense>
    </>
  );
}

async function Certificates() {
  const user = await requireUser("/dashboard/certificates");
  const runs = (await loadRuns(await getDb(), user.id)).filter((r) => isActive(r) || isFinished(r));
  if (runs.length === 0) {
    return (
      <Empty title="Nothing to download yet" action={<Button href="/events">Find a run</Button>}>
        Register for a run and your e-bib shows here.
      </Empty>
    );
  }
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {runs.map((run) => (
        <Panel key={run.id}>
          <div className="flex items-center gap-4">
            <MedalTile event={run.event} region={run.region} size={72} />
            <div className="min-w-0">
              <h2 className="text-[17px] leading-6">{run.event.title}</h2>
              <p className="text-[14px] text-ink-2">
                {run.distanceKm} km, bib {run.registration.bibNumber}
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            {isFinished(run) ? (
              <a href={`/api/documents/certificate/${run.id}`} target="_blank" className={buttonClasses("primary", "sm")}>
                <Icon name="download" size={18} />
                Certificate
              </a>
            ) : null}
            <a href={`/api/documents/bib/${run.id}`} target="_blank" className={buttonClasses("outline", "sm")}>
              <Icon name="bib" size={18} />
              E-bib
            </a>
          </div>
        </Panel>
      ))}
    </div>
  );
}
