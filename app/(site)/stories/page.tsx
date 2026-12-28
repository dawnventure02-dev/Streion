import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageIntro } from "@/components/layout/PageIntro";
import { getStories } from "@/lib/queries";

export const metadata: Metadata = { title: "Region stories", description: "Food, crafts and places from the eight regions of the Sunrise to Starlight collection." };

export default async function StoriesPage() {
  const stories = await getStories();
  return (
    <PageIntro eyebrow="Stories" title="What the medals are about" intro="Short reads on the food, crafts and places behind each region.">
      <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stories.map((s) => (
          <li key={s.slug}>
            <Link href={`/stories/${s.slug}`} className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-white hover:border-pastel-deep">
              <span className="relative block aspect-[4/3]" style={{ backgroundColor: s.region.tint }}>
                <Image src={s.region.medalFrontUrl} alt="" fill sizes="285px" className="object-contain p-6" />
              </span>
              <span className="flex flex-1 flex-col p-5">
                <span className="text-[13px] font-semibold text-ink-2">{s.region.name}</span>
                <span className="mt-1.5 font-heading text-h4 group-hover:underline">{s.title}</span>
                <span className="mt-2 text-[15px] text-ink-2">{s.summary}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </PageIntro>
  );
}
