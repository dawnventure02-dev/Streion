import type { Metadata } from "next";
import { TeamForm } from "@/components/forms/EnquiryForms";
import { PageIntro } from "@/components/layout/PageIntro";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";

export const metadata: Metadata = { title: "Team and school runs", description: "Private Streion runs for offices, schools and running clubs, with a medal for every finisher." };

const GROUPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "users", title: "Offices", text: "People in different cities run the same region in the same weeks, each at their own pace." },
  { icon: "postcard", title: "Schools", text: "A teacher or parent registers the group, and the postcards turn the run into a lesson about the region." },
  { icon: "run", title: "Clubs and families", text: "Pick a region, meet up when you can, and finish with matching medals." },
];

export default function TeamsPage() {
  return (
    <PageIntro eyebrow="Teams" title="Run it together" intro="A private run for your office, school or club. Choose the region and the dates; everyone who finishes gets a medal and a certificate.">
      <ul className="mt-12 grid gap-5 md:grid-cols-3">
        {GROUPS.map((g) => (
          <li key={g.title} className="rounded-card border border-line bg-white p-6">
            <span className="grid size-12 place-items-center rounded-full bg-pastel">
              <Icon name={g.icon} />
            </span>
            <h2 className="mt-5 text-h4">{g.title}</h2>
            <p className="mt-2 text-[15px] text-ink-2">{g.text}</p>
          </li>
        ))}
      </ul>
      <section aria-labelledby="enquire" className="mt-16 grid gap-8 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div>
          <h2 id="enquire" className="text-[30px] leading-9">
            Tell us about your group
          </h2>
          <p className="mt-3 text-ink-2">We’ll email you with dates, what each runner gets and how registration works for groups.</p>
        </div>
        <TeamForm />
      </section>
    </PageIntro>
  );
}
