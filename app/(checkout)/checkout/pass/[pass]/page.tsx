import type { Metadata } from "next";
import { count, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CheckoutLoading, Notice } from "@/components/checkout/Notice";
import { Button } from "@/components/ui/Button";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { checkoutDefaults } from "@/lib/checkout-data";
import { loadProduct, passesTaken } from "@/lib/orders/orders";
import { passBySlug, PASSES, passSale } from "@/lib/passes";
import { paymentMode } from "@/lib/payments/config";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

type Props = PageProps<"/checkout/pass/[pass]">;

export default function PassCheckoutPage(props: Props) {
  return (
    <>
      <h1 className="mb-8 text-[44px] leading-[52px] tracking-[-1.2px]">Checkout</h1>
      <Suspense fallback={<CheckoutLoading />}>
        <PassCheckout {...props} />
      </Suspense>
    </>
  );
}

async function PassCheckout({ params }: Props) {
  const { pass: slug } = await params;
  const kind = passBySlug(slug);
  if (!kind) notFound();
  const user = await requireUser(`/checkout/pass/${slug}`);
  const db = await getDb();
  const [product, taken, [owned], defaults] = await Promise.all([
    loadProduct(db, kind),
    passesTaken(db, kind, new Date()),
    db.select({ n: count() }).from(schema.passes).where(eq(schema.passes.userId, user.id)),
    checkoutDefaults(user),
  ]);
  if (!product || owned.n > 0 || paymentMode() === "off" || passSale(kind, new Date(), taken) !== "on_sale") {
    return (
      <Notice icon="card" title={owned.n > 0 ? "You already have a pass" : "This pass isn’t on sale"} actions={<Button href="/passes">See the passes</Button>}>
        <p>{owned.n > 0 ? "It covers your entries as each run opens." : "The passes page shows when each one is on sale."}</p>
      </Notice>
    );
  }
  const pass = PASSES[kind];
  return (
    <CheckoutForm
      target={{ kind: "pass", pass: slug }}
      initial={defaults.values}
      lines={[{ label: pass.name, note: `Entry to ${pass.regions.length} regional runs`, pricePaise: product.pricePaise }]}
      needs={{ bib: false, tshirt: false, adult: defaults.needsAdult }}
      shippingNote="Free shipping in India. Each medal ships after your proof for that run is approved."
      yourOrder={
        <Card step="done" title={pass.name}>
          <p className="text-ink-2">
            Pays your entry for {pass.regions.length} medals. You register for each run as it opens and complete it in its own window. One missed medal carries over into the catch-up window, 1 to 14 March 2028.
          </p>
        </Card>
      }
    />
  );
}
