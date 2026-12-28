import { isPincode, matchState } from "@/lib/india";

/**
 * City and state for a PIN code, from India Post's directory through api.postalpincode.in.
 * Only the PIN leaves the site. If the lookup is slow or down, the runner types the address instead.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/pincode/[pin]">) {
  const { pin } = await params;
  if (!isPincode(pin)) return Response.json(null, { status: 400 });
  try {
    const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: AbortSignal.timeout(4_000) });
    const [result] = (await response.json()) as { PostOffice?: { District?: string; State?: string }[] | null }[];
    const office = result?.PostOffice?.[0];
    const state = matchState(office?.State ?? "");
    if (!office?.District || !state) return Response.json(null);
    return Response.json({ city: office.District, state }, { headers: { "Cache-Control": "public, max-age=86400" } });
  } catch {
    return Response.json(null);
  }
}
