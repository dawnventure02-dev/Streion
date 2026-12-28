import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { getDb } from "@/db";
import { siteOrigin } from "@/lib/auth";
import { authMode } from "@/lib/auth/config";
import { sendEmail } from "@/lib/email";
import { runDailyJob } from "@/lib/jobs/daily";
import { removeFiles } from "@/lib/storage";

export const maxDuration = 300;

/** Vercel Cron calls this every morning (vercel.json) with "Authorization: Bearer <CRON_SECRET>". */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const given = Buffer.from(request.headers.get("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret}`);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return new Response(null, { status: 401 });
  } else if (authMode() !== "local") {
    return new Response("CRON_SECRET is not set", { status: 503 });
  }
  const result = await runDailyJob({
    db: await getDb(),
    now: new Date(),
    origin: await siteOrigin(),
    send: sendEmail,
    removeFiles: (paths) => removeFiles("proofs", paths),
  });
  revalidateTag("events", "max"); // statuses that changed overnight
  revalidateTag("announcements", "max");
  return Response.json(result);
}
