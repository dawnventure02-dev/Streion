import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";
import type { IconName } from "./icon-paths";

export type ButtonVariant = "primary" | "secondary" | "outline" | "outlineOnDark" | "offer" | "ghost" | "inverse";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap " +
  "transition-colors duration-150 select-none " +
  "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-ink disabled:border-transparent " +
  "aria-disabled:pointer-events-none aria-disabled:bg-muted aria-disabled:text-muted-ink aria-disabled:border-transparent";

// Pill shaped. One primary action per view (design 00, "Buttons").
const variants: Record<ButtonVariant, string> = {
  primary: "bg-ink text-white hover:bg-ink-hover",
  secondary: "bg-pastel text-ink hover:brightness-95",
  outline: "border-[1.2px] border-line bg-white text-ink hover:border-ink-3",
  outlineOnDark: "border-[1.2px] border-night-line text-white hover:border-night-ink",
  offer: "bg-peach text-ink hover:brightness-95",
  ghost: "text-ink hover:bg-mist",
  inverse: "bg-white text-ink hover:bg-mist",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-10 px-5 text-[14px]",
  md: "h-12 px-6 text-[16px]",
  lg: "h-14 px-7 text-[17px]",
};

const iconSizes: Record<ButtonSize, number> = { sm: 18, md: 20, lg: 22 };

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading icon. Labels must still say exactly what happens. */
  icon?: IconName;
  className?: string;
  children: ReactNode;
};

type AsButton = CommonProps & Omit<ComponentProps<"button">, keyof CommonProps> & { href?: undefined };
type AsLink = CommonProps &
  Omit<ComponentProps<typeof Link>, keyof CommonProps> & {
    href: string;
    /** Links cannot be disabled natively; this renders aria-disabled and blocks clicks. */
    disabled?: boolean;
  };

export type ButtonProps = AsButton | AsLink;

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

function ButtonContent({ icon, size, children }: { icon?: IconName; size: ButtonSize; children: ReactNode }) {
  return (
    <>
      {icon ? <Icon name={icon} size={iconSizes[size]} strokeWidth={2} /> : null}
      {children}
    </>
  );
}

export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant = "primary", size = "md", icon, className, children, disabled, ...linkProps } = props;
    return (
      <Link
        {...linkProps}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : linkProps.tabIndex}
        className={buttonClasses(variant, size, className)}
      >
        <ButtonContent icon={icon} size={size}>
          {children}
        </ButtonContent>
      </Link>
    );
  }

  const { variant = "primary", size = "md", icon, className, children, type = "button", ...buttonProps } = props;
  return (
    <button type={type} {...buttonProps} className={buttonClasses(variant, size, className)}>
      <ButtonContent icon={icon} size={size}>
        {children}
      </ButtonContent>
    </button>
  );
}
