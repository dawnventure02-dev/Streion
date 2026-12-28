import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";

/** A single centred card: payment results, and the reasons a checkout can't go ahead. */
export function Notice({ icon, tone = "calm", title, children, actions }: { icon: IconName; tone?: "good" | "calm" | "bad"; title: string; children: ReactNode; actions?: ReactNode }) {
  const disc = { good: "bg-mint text-mint-dark", calm: "bg-pastel text-ink", bad: "bg-peach-light text-rust" }[tone];
  return (
    <section className="mx-auto max-w-[640px] rounded-panel border border-line bg-white p-7 text-center sm:p-12">
      <span className={`mx-auto grid size-16 place-items-center rounded-full ${disc}`}>
        <Icon name={icon} size={30} />
      </span>
      <h1 className="mt-6 text-[34px] leading-10 tracking-[-1px]">{title}</h1>
      <div className="mt-4 flex flex-col gap-3 text-ink-2">{children}</div>
      {actions ? <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div> : null}
    </section>
  );
}

export function CheckoutLoading() {
  return (
    <div role="status" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-[60px]">
      <span className="sr-only">Loading checkout</span>
      <div className="flex flex-col gap-6">
        <div className="h-52 rounded-card bg-mist" />
        <div className="h-96 rounded-card bg-mist" />
      </div>
      <div className="h-80 rounded-card bg-mist" />
    </div>
  );
}
