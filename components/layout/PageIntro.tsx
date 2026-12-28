import type { ReactNode } from "react";

/** The page background that fades from pale blue, with the title block on top (designs 05, 06, 12). */
export function PageIntro({ eyebrow, title, intro, aside, children }: { eyebrow: string; title: ReactNode; intro?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-[linear-gradient(180deg,#D7EAFB_0px,#F6F9FC_360px)]">
      <div className="mx-auto max-w-content px-5 pt-14 pb-24 xl:px-0">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink-2">{eyebrow}</p>
            <h1 className="mt-3 text-[40px] leading-[46px] tracking-[-1.2px] md:text-h1">{title}</h1>
            {intro ? <div className="mt-4 max-w-[640px] text-[18px] leading-7 text-ink-2">{intro}</div> : null}
          </div>
          {aside}
        </div>
        {children}
      </div>
    </div>
  );
}
