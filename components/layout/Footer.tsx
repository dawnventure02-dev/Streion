import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { FOOTER_NAV, LEGAL_NAV, SITE } from "@/lib/site";

const SOCIAL: { key: keyof typeof SITE.social; icon: IconName; label: string }[] = [
  { key: "instagram", icon: "instagram", label: "Streion on Instagram" },
  { key: "youtube", icon: "youtube", label: "Streion on YouTube" },
  { key: "whatsapp", icon: "whatsapp", label: "Chat with Streion on WhatsApp" },
];

/** Dark footer: brand + four link columns, then copyright and the legal links. */
export function Footer() {
  const social = SOCIAL.filter((s) => SITE.social[s.key]);
  return (
    <footer className="bg-ink text-night-ink">
      <div className="mx-auto max-w-content px-5 pt-[72px] pb-10 xl:px-0">
        {/* Design (1440 wide): brand in a 440 px column, then four link columns.
            Narrower screens put the brand on its own row so the links never squeeze. */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 xl:grid-cols-[440px_repeat(4,1fr)] xl:gap-0">
          <div className="col-span-2 max-w-[320px] md:col-span-4 xl:col-span-1">
            <Logo tone="light" />
            <p className="mt-5 text-[15px] leading-6">{SITE.tagline}</p>
            {social.length > 0 ? (
              <ul className="mt-8 flex gap-3">
                {social.map((s) => (
                  <li key={s.key}>
                    <a
                      href={SITE.social[s.key] ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="grid size-10 place-items-center rounded-full border-[1.2px] border-night-line text-white hover:border-night-ink"
                    >
                      <Icon name={s.icon} size={20} strokeWidth={1.7} title={s.label} />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {FOOTER_NAV.map((column) => (
            <nav key={column.heading} aria-label={column.heading}>
              <h2 className="font-sans text-[15px] leading-6 font-bold text-white">{column.heading}</h2>
              <ul className="mt-3.5 flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link href={link.href} className="rounded-sm text-[15px] leading-6 hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-16 flex flex-col gap-4 border-t border-night-line pt-6 text-[14px] md:flex-row md:items-center md:justify-between">
          <p>{SITE.copyright}</p>
          <ul className="flex gap-7">
            {LEGAL_NAV.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="rounded-sm hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
