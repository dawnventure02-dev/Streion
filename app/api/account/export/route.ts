import { getDb } from "@/db";
import { collectAccountData } from "@/lib/account/service";
import { getCurrentUser } from "@/lib/auth";
import { readFile } from "@/lib/storage";
import { zip } from "@/lib/zip";

export const maxDuration = 60;

/** "Download my data": a ZIP with my-data.json and the runner's own images. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const { data, files } = await collectAccountData(await getDb(), user.id, user.email);

  async function* entries() {
    yield { name: "my-data.json", data: Buffer.from(JSON.stringify(data, null, 2)) };
    for (const [bucket, paths] of [["proofs", files.proofs], ["gallery", files.gallery]] as const) {
      for (const path of paths) {
        const image = await readFile(bucket, path);
        if (image) yield { name: `${bucket}/${path.split("/").pop()}`, data: image };
      }
    }
  }
  const parts = zip(entries());
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { value, done } = await parts.next();
      if (done) controller.close();
      else controller.enqueue(new Uint8Array(value));
    },
  });
  return new Response(body, {
    headers: { "Content-Type": "application/zip", "Content-Disposition": 'attachment; filename="streion-my-data.zip"', "Cache-Control": "private, no-store" },
  });
}
