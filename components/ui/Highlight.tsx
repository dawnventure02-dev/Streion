import type { ReactNode } from "react";

const MARKER = {
  light: "var(--color-pastel)",
  dark: "#2B3D66", // on navy sections
};

/** The marker behind key words in headings ("Collect all of India.", "Starlight"). */
export function Highlight({ children, tone = "light" }: { children: ReactNode; tone?: keyof typeof MARKER }) {
  const c = MARKER[tone];
  return (
    <span
      className="box-decoration-clone px-1.5 -mx-1.5"
      style={{ backgroundImage: `linear-gradient(transparent 55%, ${c} 55%, ${c} 94%, transparent 94%)` }}
    >
      {children}
    </span>
  );
}
