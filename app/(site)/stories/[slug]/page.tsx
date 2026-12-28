import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/Button";
import { getStories } from "@/lib/queries";

type Props = PageProps<"/stories/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const story = (await getStories()).find((s) => s.slug === slug);
  return story ? { title: story.title, description: story.summary } : { title: "Story not found", robots: { index: false } };
}

export default function StoryPage({ params }: Props) {
  return (
    <div className="bg-[linear-gradient(180deg,#D7EAFB_0px,#F6F9FC_360px)]">
      <div className="mx-auto min-h-[600px] max-w-[760px] px-5 pt-14 pb-24">
        <Link href="/stories" className="text-[15px] font-semibold text-link underline">
          All stories
        </Link>
        <Suspense fallback={<p className="mt-8 text-ink-2">Opening the story…</p>}>
          <Story params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Story({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const story = (await getStories()).find((s) => s.slug === slug);
  if (!story) notFound();
  return (
    <article className="mt-8">
      <p className="text-[15px] font-semibold text-ink-2">{story.region.name}</p>
      <h1 className="mt-3 text-[40px] leading-[46px] tracking-[-1.2px]">{story.title}</h1>
      <p className="mt-4 text-[20px] leading-8 text-ink-2">{story.summary}</p>
      <div className="relative mt-10 aspect-[16/9] overflow-hidden rounded-panel" style={{ backgroundColor: story.region.tint }}>
        <Image src={story.region.medalFrontUrl} alt={`${story.region.name} medal`} fill sizes="760px" className="object-contain p-8" />
      </div>
      <div className="mt-10 flex flex-col gap-5 text-[18px] leading-8">
        {story.body.split(/\n{2,}/).map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <Button href={`/events/${story.region.slug}`} className="mt-10">
        See the {story.region.name} run
      </Button>
    </article>
  );
}
