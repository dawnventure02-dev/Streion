import { Suspense, type ReactNode } from "react";
import { logOut } from "@/app/(auth)/actions";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";
import { SideNav, SideNavList, type SideNavItem } from "./SideNav";

/** Sidebar on the left, page on the right (design 10). Used by the dashboard and the admin panel. */
export function Shell({ items, label, aside, children }: { items: readonly SideNavItem[]; label: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 flex-col lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <div className="border-b border-line bg-white lg:border-r lg:border-b-0">
        <div className="flex flex-col lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:p-4">
          <div className="px-5 pt-5 pb-3 lg:px-3 lg:pt-3 lg:pb-12">
            <Logo />
          </div>
          <div className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:p-0">
            <Suspense fallback={<SideNavList items={items} label={label} pathname={null} />}>
              <SideNav items={items} label={label} />
            </Suspense>
            {aside ? <div className="hidden pt-10 lg:block">{aside}</div> : null}
            <form action={logOut} className="lg:mt-auto lg:pt-8">
              <button type="submit" className="flex h-[46px] w-full items-center gap-3 rounded-input px-4 text-[15px] font-medium whitespace-nowrap text-ink-2 hover:bg-mist hover:text-ink lg:gap-4 lg:px-5">
                <Icon name="logout" size={19} />
                Log out
              </button>
            </form>
          </div>
        </div>
      </div>
      <main className="w-full min-w-0 px-5 pt-8 pb-20 lg:px-10 lg:pt-10">
        <div className="mx-auto max-w-[1100px]">{children}</div>
      </main>
    </div>
  );
}

export function PageTitle({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[36px] leading-[42px] tracking-[-1px]">{title}</h1>
        {children ? <div className="mt-2 max-w-[680px] text-ink-2">{children}</div> : null}
      </div>
      {actions}
    </div>
  );
}

export function Panel({ title, note, action, className = "", children }: { title?: string; note?: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`rounded-card border border-line bg-white p-5 sm:p-7 ${className}`}>
      {title ? (
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-h4">{title}</h2>
            {note ? <p className="text-[14px] text-ink-2">{note}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function PageLoading() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading</span>
      <div className="h-12 w-72 max-w-full rounded-card bg-mist" />
      <div className="h-36 rounded-card bg-mist" />
      <div className="h-72 rounded-card bg-mist" />
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-card border border-dashed border-pastel-deep bg-white px-6 py-12 text-center">
      <h2 className="text-h4">{title}</h2>
      <p className="mx-auto mt-2 max-w-[460px] text-ink-2">{children}</p>
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </section>
  );
}
