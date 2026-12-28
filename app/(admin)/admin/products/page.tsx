import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { Suspense } from "react";
import { savePrice } from "@/app/(admin)/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field } from "@/components/ui/Field";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Products and prices" };

export default function ProductsPage() {
  return (
    <>
      <PageTitle title="Products and prices">Prices include GST. A change affects new checkouts only; earlier orders keep their price.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Prices />
      </Suspense>
    </>
  );
}

type Product = typeof schema.products.$inferSelect;

async function Prices() {
  await requireRole(["admin"], "/admin/products");
  const db = await getDb();
  const [products, events] = await Promise.all([db.select().from(schema.products), db.select().from(schema.events).orderBy(desc(schema.events.opensAt))]);
  const general = [
    { kind: "founders_pass", label: "Founders Pass" },
    { kind: "series_pass", label: "Series Pass" },
    { kind: "board", label: "Display board" },
  ] as const;
  return (
    <div className="flex flex-col gap-6">
      <Panel title="Passes and board">
        <div className="grid gap-8 md:grid-cols-3">
          {general.map(({ kind, label }) => (
            <PriceForm key={kind} label={label} eventId={null} kind={kind} product={products.find((p) => p.kind === kind)} />
          ))}
        </div>
      </Panel>
      {events.map((e) => (
        <Panel key={e.id} title={`${e.title}${e.isCatchUp ? " (catch-up)" : ""}`}>
          <div className="grid gap-8 md:grid-cols-2">
            <PriceForm label="Entry" eventId={e.id} kind="entry" product={products.find((p) => p.eventId === e.id && p.kind === "entry")} />
            <PriceForm label="T-shirt" eventId={e.id} kind="addon_tshirt" product={products.find((p) => p.eventId === e.id && p.kind === "addon_tshirt")} />
          </div>
        </Panel>
      ))}
    </div>
  );
}

function PriceForm({ label, eventId, kind, product }: { label: string; eventId: string | null; kind: Product["kind"]; product?: Product }) {
  return (
    <AdminForm action={savePrice.bind(null, eventId, kind)} submit="Save" variant="secondary">
      <Field label={`${label}, in rupees`} name="price" inputMode="decimal" defaultValue={product ? String(product.pricePaise / 100) : ""} placeholder="Not sold yet" />
      <Checkbox name="isActive" defaultChecked={product?.isActive ?? true}>
        On sale
      </Checkbox>
    </AdminForm>
  );
}
