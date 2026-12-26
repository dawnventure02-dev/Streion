import { Board } from "@/components/board/Board";
import { Logo } from "@/components/brand/Logo";

/**
 * Sign-up and log-in screens (designs 08a, 08b): a pastel panel with the board on the left,
 * the form on the right, no site header. Below 1024 px the panel shrinks to the logo.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,640fr)_minmax(0,800fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-b from-[#cfe5fa] via-[#eef5fc] to-peach-light px-14 py-16 lg:flex xl:px-20">
        <Logo />
        <div className="relative my-10 w-full max-w-[320px] self-center">
          <div aria-hidden className="absolute -top-24 -right-36 size-[260px] rounded-full bg-peach/70" />
          <Board collected={[1, 4]} className="relative drop-shadow-[0_18px_30px_rgba(19,32,59,0.18)]" />
        </div>
        <div>
          <p className="font-heading text-[40px] leading-[46px] font-bold tracking-[-1.2px] text-ink">Your board is waiting.</p>
          <p className="mt-4 max-w-[460px] text-[18px] leading-7 text-ink-2">
            Track every run, upload proof, follow your medal’s delivery and see your board fill up.
          </p>
        </div>
      </aside>
      <div className="flex flex-col bg-bg px-5 py-8 sm:px-10 lg:justify-center lg:px-16 lg:py-16 xl:px-[140px]">
        <Logo className="mb-10 lg:hidden" />
        <main className="w-full max-w-[480px]">{children}</main>
      </div>
    </div>
  );
}
