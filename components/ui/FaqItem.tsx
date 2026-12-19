import { Icon } from "./Icon";
import { cn } from "@/lib/cn";

/**
 * One question (design 00 "Cards and lists", design 07). A native <details>, so it opens without
 * JavaScript and keyboards and screen readers handle it out of the box.
 */
export function FaqItem({ question, answer, open = false, className }: { question: string; answer: string; open?: boolean; className?: string }) {
  return (
    <details
      open={open}
      className={cn(
        "group rounded-[18px] border border-line bg-white open:border-[1.5px] open:border-pastel-deep",
        className,
      )}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-[18px] px-7 py-[22px] text-[18px] leading-6 font-semibold [&::-webkit-details-marker]:hidden">
        {question}
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mist group-open:bg-pastel">
          <Icon name="plus" size={18} strokeWidth={2.2} className="group-open:hidden" />
          <Icon name="minus" size={18} strokeWidth={2.2} className="hidden group-open:block" />
        </span>
      </summary>
      <p className="-mt-2 px-7 pr-16 pb-6 text-ink-2">{answer}</p>
    </details>
  );
}
