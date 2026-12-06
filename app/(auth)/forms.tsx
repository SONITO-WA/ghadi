"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { PackageSearch, Truck } from "lucide-react";
import { useT } from "@/components/I18nProvider";
import { FormMessage, SubmitButton } from "@/components/ui";
import { fmt } from "@/lib/i18n/fmt";
import { CITIES } from "@/lib/cities";
import { forgotAction, loginAction, resendOtpAction, resetAction, signupAction, verifyOtpAction } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const { t } = useT();
  const [state, action] = useActionState(loginAction, null);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="field">
        <label htmlFor="email" className="label">{t.auth.email}</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" dir="ltr" />
      </div>
      <div className="field">
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="label">{t.auth.password}</label>
          <Link href="/mot-de-passe-oublie" className="text-sm font-bold text-royal hover:underline">{t.auth.forgot}</Link>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" dir="ltr" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary h-13 w-full">{t.auth.submitLogin}</SubmitButton>
    </form>
  );
}

export function SignupForm({ next, defaultRole }: { next?: string; defaultRole: "CLIENT" | "CARRIER" }) {
  const { t, locale } = useT();
  const [state, action] = useActionState(signupAction, null);
  const [role, setRole] = useState(defaultRole);
  const roles = [
    { id: "CLIENT" as const, icon: PackageSearch, title: t.auth.roleClient, d: t.auth.roleClientD },
    { id: "CARRIER" as const, icon: Truck, title: t.auth.roleCarrier, d: t.auth.roleCarrierD },
  ];
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <fieldset>
        <legend className="label">{t.auth.iAm}</legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {roles.map((r) => (
            <label key={r.id} className={`cursor-pointer rounded-2xl border-2 p-4 transition-colors ${role === r.id ? "border-royal bg-royal-50/60" : "border-line bg-white hover:border-royal/50"}`}>
              <input type="radio" name="role" value={r.id} checked={role === r.id} onChange={() => setRole(r.id)} className="sr-only" />
              <r.icon className="size-6 text-royal" aria-hidden />
              <span className="mt-2 block font-extrabold">{r.title}</span>
              <span className="block text-sm text-ink-soft">{r.d}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="name" className="label">{t.auth.name}</label>
        <input id="name" name="name" required autoComplete="name" className="input" />
      </div>
      {role === "CARRIER" && (
        <div className="field">
          <label htmlFor="companyName" className="label">{t.auth.company}</label>
          <input id="companyName" name="companyName" required className="input" />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="phone" className="label">{t.auth.phone}</label>
          <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="+212 6…" className="input num" dir="ltr" />
        </div>
        <div className="field">
          <label htmlFor="city" className="label">{t.auth.city}</label>
          <select id="city" name="city" className="input" defaultValue="">
            <option value="">—</option>
            {CITIES.map((c) => <option key={c.slug} value={c.slug}>{c[locale]}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="email" className="label">{t.auth.email}</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="password" className="label">{t.auth.password}</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" dir="ltr" aria-describedby="pwhint" />
        <p id="pwhint" className="hint">{t.auth.passwordHint}</p>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary h-13 w-full">{t.auth.submitSignup}</SubmitButton>
      <p className="text-xs text-ink-soft">{t.auth.consent}</p>
    </form>
  );
}

export function OtpForm({ next, phone, devCode }: { next?: string; phone: string; devCode?: string | null }) {
  const { t } = useT();
  const [state, action] = useActionState(verifyOtpAction, null);
  const [resent, resend] = useActionState(resendOtpAction, null);
  const code = (resent?.data?.code as string | undefined) ?? devCode;
  return (
    <div className="grid gap-4">
      <p className="text-ink-soft">{fmt(t.auth.otpLead, { phone })}</p>
      {code && <p className="rounded-xl bg-royal-50 px-4 py-3 text-sm font-bold text-royal">{fmt(t.auth.otpDev, { code })}</p>}
      <form action={action} className="grid gap-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required aria-label={t.auth.otpTitle} className="input h-16 text-center text-3xl font-extrabold tracking-[0.5em] num" dir="ltr" />
        <FormMessage state={state} />
        <SubmitButton className="btn btn-primary h-13">{t.auth.otpSubmit}</SubmitButton>
      </form>
      <div className="flex items-center justify-between">
        <form action={resend}><SubmitButton className="btn btn-sm hover:bg-sand/70">{t.auth.otpResend}</SubmitButton></form>
        <Link href={next || "/espace"} className="btn btn-sm hover:bg-sand/70">{t.auth.otpSkip}</Link>
      </div>
    </div>
  );
}

export function ForgotForm() {
  const { t } = useT();
  const [state, action] = useActionState(forgotAction, null);
  const link = state?.data?.link as string | undefined;
  return (
    <form action={action} className="grid gap-4">
      <div className="field">
        <label htmlFor="email" className="label">{t.auth.email}</label>
        <input id="email" name="email" type="email" required className="input" dir="ltr" />
      </div>
      <FormMessage state={state} okText={t.auth.forgotSent} />
      {link && <Link href={link.replace(/^https?:\/\/[^/]+/, "")} className="break-all text-sm font-bold text-royal underline">{link}</Link>}
      <SubmitButton className="btn btn-primary h-13">{t.auth.forgotSubmit}</SubmitButton>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const { t } = useT();
  const [state, action] = useActionState(resetAction, null);
  if (state?.ok) {
    return (
      <div className="grid gap-4">
        <FormMessage state={state} okText={t.auth.resetDone} />
        <Link href="/connexion" className="btn btn-primary">{t.auth.submitLogin}</Link>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="token" value={token} />
      <div className="field">
        <label htmlFor="password" className="label">{t.auth.password}</label>
        <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" className="input" dir="ltr" />
        <p className="hint">{t.auth.passwordHint}</p>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary h-13">{t.auth.resetSubmit}</SubmitButton>
    </form>
  );
}
