import type { Metadata } from "next";
import { count, eq } from "drizzle-orm";
import { Suspense } from "react";
import { Card, CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CheckoutLoading, Notice } from "@/components/checkout/Notice";
import { Button } from "@/components/ui/Button";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { checkoutDefaults } from "@/lib/checkout-data";
import { hasBoard, loadProduct } from "@/lib/orders/orders";
import { paymentMode } from "@/lib/payments/config";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function BoardCheckoutPage() {
  return (
    <>
      <h1 className="mb-8 text-[44px] leading-[52px] tracking-[-1.2px]">Checkout</h1>
      <Suspense fallback={<CheckoutLoading />}>
        <BoardCheckout />
      </Suspense>
    </>
  );
}

async function BoardCheckout() {
  const user = await requireUser("/checkout/board");
  const db = await getDb();
  const [product, [medals], owned, defaults] = await Promise.all([
    loadProduct(db, "board"),
    db.select({ n: count() }).from(schema.collectedMedals).where(eq(schema.collectedMedals.userId, user.id)),
    hasBoard(db, user.id),
    checkoutDefaults(user),
  ]);
  if (!product || owned || medals.n < 8 || paymentMode() === "off") {
    return (
      <Notice icon="board" title={owned ? "You already have your board" : medals.n < 8 ? "Finish all eight first" : "The board isn’t on sale yet"} actions={<Button href="/dashboard">Open my dashboard</Button>}>
        <p>{owned ? "Its tracking is on your dashboard." : `You have ${medals.n} of 8 medals. The board unlocks when you have them all.`}</p>
      </Notice>
    );
  }
  return (
    <CheckoutForm
      target={{ kind: "board" }}
      initial={defaults.values}
      lines={[{ label: "Sunrise to Starlight board", pricePaise: product.pricePaise }]}
      needs={{ bib: false, tshirt: false, adult: defaults.needsAdult }}
      shippingNote="Free shipping in India."
      yourOrder={
        <Card step="done" title="Your board">
          <p className="text-ink-2">The display board with a place for each of your eight medals.</p>
        </Card>
      }
    />
  );
}
