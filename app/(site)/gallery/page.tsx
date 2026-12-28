import type { Metadata } from "next";
import { GalleryBrowser } from "@/components/community/GalleryBrowser";
import { PageIntro } from "@/components/layout/PageIntro";
import { Button } from "@/components/ui/Button";
import { Highlight } from "@/components/ui/Highlight";
import { Icon } from "@/components/ui/Icon";
import { getPhotos } from "@/lib/queries";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Gallery", description: "Medals, finish lines and early mornings from people running Streion regions all over India." };

export default async function GalleryPage() {
  const photos = await getPhotos();
  return (
    <PageIntro
      eyebrow="Gallery"
      title={
        <>
          Medals, finish lines and <Highlight>mornings</Highlight>
        </>
      }
      intro={`Photos from people running Streion regions all over India. Tag ${SITE.hashtag} when you share yours.`}
      aside={
        <Button href="/dashboard/share#photo" size="lg" icon="upload" className="self-start md:self-auto">
          Share your photo
        </Button>
      }
    >
      {photos.length ? (
        <GalleryBrowser photos={photos} />
      ) : (
        <div className="mt-14 flex flex-col items-center rounded-panel border-2 border-dashed border-pastel-deep bg-white px-6 py-16 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-mist">
            <Icon name="image" size={28} />
          </span>
          <h2 className="mt-5 text-[30px] leading-9">The first photos are on their way</h2>
          <p className="mt-3 max-w-[480px] text-ink-2">Finish a run and yours could open the gallery.</p>
          <Button href="/events" className="mt-6">
            See open events
          </Button>
        </div>
      )}
      <section id="share" aria-labelledby="share-title" className="mt-20 flex scroll-mt-6 flex-col gap-6 rounded-panel bg-pastel p-8 md:flex-row md:items-center md:justify-between md:p-14">
        <div>
          <h2 id="share-title" className="text-[34px] leading-10 tracking-[-1px]">
            Share your finish
          </h2>
          <p className="mt-3 max-w-[480px] text-ink-2">Upload a photo of your run or your medal. We check each one before it shows, and you can take it down whenever you like.</p>
        </div>
        <Button href="/dashboard/share#photo" icon="upload" className="self-start md:self-auto">
          Upload a photo
        </Button>
      </section>
    </PageIntro>
  );
}
