import "server-only";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadOrder, type LoadedOrder } from "@/lib/orders/orders";

/** The order in ?order=, only if it belongs to the signed-in runner. Anything else is "not found". */
export async function ownOrderFromQuery(searchParams: Promise<Record<string, string | string[] | undefined>>, path: string): Promise<LoadedOrder> {
  const { order: id } = await searchParams;
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(`${path}?order=${id}`);
  const found = await loadOrder(await getDb(), id);
  if (!found || found.order.userId !== user.id) notFound();
  return found;
}
