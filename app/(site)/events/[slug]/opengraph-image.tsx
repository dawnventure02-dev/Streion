import { formatDateRange } from "@/lib/format";
import { getPublicEvents } from "@/lib/queries";
import { SHARE_SIZE, shareImage } from "@/lib/share-image";

export const alt = "A Streion run and its medal";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = (await getPublicEvents()).find((e) => e.slug === slug);
  if (!event) return shareImage({ title: "Streion", note: "Virtual runs across India", art: null, tint: "#D7EAFB" });
  return shareImage({
    title: event.title,
    note: [event.region?.name, `Run ${formatDateRange(event.runWindowStart, event.runWindowEnd)}`].filter(Boolean).join(". "),
    art: event.region ? `medals/medal-${event.region.number}-front.svg` : null,
    tint: event.region?.tint ?? "#FFEBDF",
  });
}
