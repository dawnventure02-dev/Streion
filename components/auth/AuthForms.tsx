"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState, useState, type ComponentProps } from "react";
import {
  logIn,
  requestPasswordReset,
  resendCode,
  sendLoginCode,
  setNewPassword,
  signUp,
  verifyCode,
  type FormState,
} from "@/app/(auth)/actions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { PASSWORD_HINT } from "@/lib/auth-rules";
import { cn } from "@/lib/cn";

/* Forms for designs 08a and 08b, plus the undesigned code, forgot and reset steps in the same style. */

/** Carries ?next= from the URL into the form, so the runner returns where they started. */
export function NextHidden() {
  return (
    <Suspense fallback={null}>
      <NextInputInner />
    </Suspense>
  );
}

function NextInputInner() {
  const next = useSearchParams().get("next");
  return next ? <input type="hidden" name="next" value={next} /> : null;
}

/** Keeps the href's ?next= when moving between log-in, sign-up and code pages. */
export function AuthLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Suspense fallback={<Link href={href} className={className}>{children}</Link>}>
      <AuthLinkInner href={href} className={className}>
        {children}
      </AuthLinkInner>
    </Suspense>
  );
}

function AuthLinkInner({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  const next = useSearchParams().get("next");
  return (
    <Link href={next ? `${href}?next=${encodeURIComponent(next)}` : href} className={className}>
      {children}
    </Link>
  );
}

function PasswordField(props: Omit<ComponentProps<typeof Field>, "type" | "icon" | "trailing">) {
  const [visible, setVisible] = useState(false);
  return (
    <Field
      {...props}
      type={visible ? "text" : "password"}
      icon="lock"
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-mist"
        >
          <Icon name="eye" size={20} strokeWidth={1.8} />
        </button>
      }
    />
  );
}

function FormMessage({ state }: { state: FormState }) {
  return (
    <p role="status" className={cn("min-h-5 text-small", state?.message ? "text-mint-dark" : "text-error-ink")}>
      {state?.error ?? state?.message}
    </p>
  );
}

function Checkbox({ name, children, defaultChecked, error }: { name: string; children: React.ReactNode; defaultChecked?: boolean; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex cursor-pointer items-start gap-3 text-[16px] leading-6 text-ink">
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          aria-invalid={error ? true : undefined}
          className="mt-0.5 size-5 shrink-0 cursor-pointer rounded-[5px] accent-ink"
        />
        <span>{children}</span>
      </label>
      {error ? <p className="pl-8 text-caption text-error-ink">{error}</p> : null}
    </div>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signUp, null);
  const v = state?.values;
  const e = state?.fieldErrors;
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <NextHidden />
      <Field label="Full name" name="fullName" icon="user" autoComplete="name" placeholder="Aarav Sharma" defaultValue={v?.fullName} error={e?.fullName} required />
      <Field label="Email" name="email" type="email" icon="mail" autoComplete="email" placeholder="you@example.com" defaultValue={v?.email} error={e?.email} required />
      <div className="flex flex-col gap-2">
        <span aria-hidden className="text-[14px] leading-5 font-semibold text-ink">
          Mobile number
        </span>
        <div className="grid grid-cols-[92px_minmax(0,1fr)] items-start gap-3">
          {/* Only Indian numbers for now, so the country code is fixed rather than a one-item menu. */}
          <span aria-hidden className="flex h-[52px] items-center rounded-input border-[1.2px] border-line bg-white px-4 text-[16px] font-semibold text-ink">
            +91
          </span>
          <Field
            label="Mobile number, 10 digits after +91"
            className="[&>label]:sr-only"
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="98765 43210"
            defaultValue={v?.phone}
            error={e?.phone}
            required
          />
        </div>
      </div>
      <PasswordField label="Password" name="password" autoComplete="new-password" hint={PASSWORD_HINT} error={e?.password} required />
      <div className="flex flex-col gap-3">
        <Checkbox name="emailOptIn">Email me when a new region opens</Checkbox>
        <Checkbox name="adult" error={e?.adult}>
          I am 18 or older
        </Checkbox>
      </div>
      <Button type="submit" size="lg" disabled={pending} className="mt-1 w-full">
        {pending ? "Creating account…" : "Create account"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

export function LogInForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(logIn, null);
  const e = state?.fieldErrors;
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <NextHidden />
      <Field
        label="Email or mobile number"
        name="identifier"
        icon="mail"
        autoComplete="username"
        placeholder="you@example.com"
        defaultValue={state?.values?.identifier}
        error={e?.identifier}
        required
      />
      <div className="flex flex-col gap-3">
        <PasswordField label="Password" name="password" autoComplete="current-password" error={e?.password} required />
        <Link href="/forgot-password" className="self-end text-[15px] font-semibold text-link hover:underline">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Logging in…" : "Log in"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

export function CodeRequestForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(sendLoginCode, null);
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <NextHidden />
      <Field
        label="Email or mobile number"
        name="identifier"
        icon="mail"
        autoComplete="username"
        placeholder="you@example.com"
        hint="We email the code to the address on your account."
        defaultValue={state?.values?.identifier}
        error={state?.fieldErrors?.identifier}
        required
      />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Sending…" : "Send me a code"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

export function VerifyForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(verifyCode, null);
  const [resent, resend, resending] = useActionState<FormState, FormData>(resendCode, null);
  return (
    <div className="flex flex-col gap-4">
      <form action={action} noValidate className="flex flex-col gap-5">
        <Field
          label="6-digit code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          placeholder="123456"
          error={state?.fieldErrors?.code}
          className="[&_input]:text-[22px] [&_input]:tracking-[6px]"
          required
        />
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? "Checking…" : "Continue"}
        </Button>
        <FormMessage state={state} />
      </form>
      <form action={resend} className="flex flex-col items-start gap-2">
        <button type="submit" disabled={resending} className="text-[15px] font-semibold text-link hover:underline disabled:text-muted-ink">
          {resending ? "Sending…" : "Send a new code"}
        </button>
        <FormMessage state={resent} />
      </form>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, null);
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <Field
        label="Email"
        name="email"
        type="email"
        icon="mail"
        autoComplete="email"
        placeholder="you@example.com"
        defaultValue={state?.values?.email}
        error={state?.fieldErrors?.email}
        required
      />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Sending…" : "Email me a reset link"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(setNewPassword, null);
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <PasswordField label="New password" name="password" autoComplete="new-password" hint={PASSWORD_HINT} error={state?.fieldErrors?.password} required />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Saving…" : "Save new password"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
