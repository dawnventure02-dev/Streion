import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageIntro } from "@/components/layout/PageIntro";
import { Button } from "@/components/ui/Button";
import { FaqItem } from "@/components/ui/FaqItem";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { getFaq } from "@/lib/queries";

export const metadata: Metadata = { title: "How it works", description: "How a Streion virtual run works, from registering to the medal at your door, and what good proof looks like." };

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "pin", title: "Pick a run and a distance", text: "Choose a region or a festival run that is open, then a distance that suits you. Register with your address, so we know where the medal goes." },
  { icon: "postcard", title: "Get your e-bib and postcards", text: "Your e-bib is ready to download as soon as you register, and postcards from the region open on your dashboard." },
  { icon: "run", title: "Go the distance", text: "Run or walk anywhere, on any day of the run window. One long run or several short ones: they add up." },
  { icon: "upload", title: "Send your proof", text: "Paste a shared activity link, or upload a screenshot from your fitness app. Send one for each activity." },
  { icon: "check", title: "We check it", text: "A person looks at every proof, usually within two working days. If something is missing we tell you what, and you can send it again before your deadline." },
  { icon: "medal", title: "Your medal ships", text: "Free to any address in India, with a tracking link by email. Your certificate is ready straight away." },
];

export default async function HowItWorksPage() {
  const questions = (await getFaq()).filter((q) => q.topic === "Distance and tracking");
  return (
    <PageIntro eyebrow="How it works" title="From your front door to a medal" intro="No start line, no crowd and no timing chip. Here is the whole thing, step by step.">
      <ol className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-card border border-line bg-white p-6">
            <span className="flex items-center justify-between">
              <span className="grid size-12 place-items-center rounded-full bg-pastel">
                <Icon name={s.icon} />
              </span>
              <span aria-hidden className="font-heading text-[30px] font-bold text-pastel-deep">
                {i + 1}
              </span>
            </span>
            <h2 className="mt-5 text-h4">{s.title}</h2>
            <p className="mt-2 text-[15px] text-ink-2">{s.text}</p>
          </li>
        ))}
      </ol>

      <section aria-labelledby="proof" className="mt-20">
        <h2 id="proof" className="text-[34px] leading-10 tracking-[-1px]">
          What good proof looks like
        </h2>
        <p className="mt-3 max-w-[640px] text-ink-2">We need to see three things: the distance, a date inside the run window, and that it’s yours.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Examples good title="This works">
            <li>A public Strava, Garmin Connect or Nike Run Club link</li>
            <li>A full screenshot with the distance, date and your name</li>
            <li>A photo of the treadmill display, with the date and distance readable</li>
            <li>Several activities that add up to your distance</li>
          </Examples>
          <Examples title="This doesn’t">
            <li>A link to a private activity: we can’t open it</li>
            <li>A cropped or blurry picture with no date</li>
            <li>An activity from before or after the run window</li>
            <li>Someone else’s activity, or an edited image</li>
          </Examples>
        </div>
      </section>

      <section aria-labelledby="deadline" className="mt-20 grid gap-8 rounded-panel bg-ink p-8 text-night-ink md:grid-cols-2 md:p-12">
        <div>
          <h2 id="deadline" className="text-[30px] leading-9 text-white">
            Your deadline
          </h2>
          <p className="mt-3">Your dashboard shows the last day to send proof and how many days are left. It is never later than 7 days after the run window ends. We email you 7 days before, 2 days before and on the day.</p>
        </div>
        <div>
          <h2 className="text-[30px] leading-9 text-white">If you miss it</h2>
          <p className="mt-3">The run closes without a medal. All registrations are final, with no returns or refunds, so send what you have early: you can always add more.</p>
        </div>
      </section>

      <section aria-labelledby="questions" className="mt-20 grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div>
          <h2 id="questions" className="text-[30px] leading-9">
            Questions about proof
          </h2>
          <Button href="/faq" variant="outline" size="sm" className="mt-5">
            Read all FAQs
          </Button>
        </div>
        <div className="flex flex-col gap-3">
          {questions.map((q) => (
            <FaqItem key={q.question} question={q.question} answer={q.answer} />
          ))}
        </div>
      </section>
      <div className="mt-16 text-center">
        <Button href="/events" size="lg">
          Find a run
        </Button>
      </div>
    </PageIntro>
  );
}

function Examples({ title, good = false, children }: { title: string; good?: boolean; children: ReactNode }) {
  return (
    <div className="rounded-card border border-line bg-white p-6">
      <h3 className="flex items-center gap-3 text-h4">
        <span className={good ? "grid size-8 place-items-center rounded-full bg-mint text-mint-dark" : "grid size-8 place-items-center rounded-full bg-peach-light text-rust"}>
          <Icon name={good ? "check" : "x"} size={18} strokeWidth={2.2} />
        </span>
        {title}
      </h3>
      <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 text-[15px] text-ink-2">{children}</ul>
    </div>
  );
}
