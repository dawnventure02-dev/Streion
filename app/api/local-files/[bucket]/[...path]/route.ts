import { localFiles, localLinkIsValid, MAX_UPLOAD_BYTES } from "@/lib/storage";
import { authMode } from "@/lib/auth/config";

/** Local development only: the in-memory stand-in for Supabase Storage (lib/storage). */
type Context = RouteContext<"/api/local-files/[bucket]/[...path]">;

async function keyOf(params: Context["params"]) {
  const { bucket, path } = await params;
  return `${bucket}/${path.join("/")}`;
}

export async function PUT(request: Request, { params }: Context) {
  const key = await keyOf(params);
  const query = new URL(request.url).searchParams;
  if (!localLinkIsValid("put", key, query.get("expires"), query.get("token"))) return new Response(null, { status: 403 });
  const data = Buffer.from(await request.arrayBuffer());
  if (data.length > MAX_UPLOAD_BYTES) return new Response(null, { status: 413 });
  localFiles.set(key, { data, type: "application/octet-stream" });
  return new Response(null, { status: 200 });
}

export async function GET(request: Request, { params }: Context) {
  const key = await keyOf(params);
  const query = new URL(request.url).searchParams;
  const open = authMode() === "local" && key.startsWith("gallery/");
  if (!open && !localLinkIsValid("get", key, query.get("expires"), query.get("token"))) return new Response(null, { status: 403 });
  const file = localFiles.get(key);
  if (!file) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(file.data), { headers: { "Content-Type": file.type, "X-Content-Type-Options": "nosniff" } });
}
