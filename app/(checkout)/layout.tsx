import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";

/** Checkout has its own quiet header (design 09): no menu to wander off to. */
export default function CheckoutLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-[84px] max-w-content items-center justify-between px-5 xl:px-0">
          <Logo />
          <p className="flex items-center gap-2 text-[15px] font-semibold">
            <Icon name="lock" size={18} className="text-mint-dark" />
            Secure checkout
          </p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-content flex-1 px-5 pt-12 pb-24 xl:px-0">{children}</main>
    </>
  );
}
