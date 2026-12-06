"use client";

import { useFormStatus } from "react-dom";
import { Loader2, Star } from "lucide-react";
import { useT } from "./I18nProvider";
import type { ActionState } from "@/lib/action";

export function SubmitButton({ children, className = "btn btn-primary", pendingLabel, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  const { t } = useT();
  return (
    <button type="submit" className={className} disabled={pending || rest.disabled} aria-busy={pending} {...rest}>
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {pendingLabel ?? t.common.loading}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Message d'erreur / succès d'une Server Action, annoncé aux lecteurs d'écran. */
export function FormMessage({ state, okText }: { state: ActionState; okText?: string }) {
  const { t } = useT();
  if (!state) return null;
  if (state.error) {
    const msg = (t.errors as Record<string, string>)[state.error] ?? t.errors.UNKNOWN;
    return (
      <p role="alert" className="rounded-xl bg-bad-50 px-4 py-3 text-sm font-semibold text-bad">
        {msg}
      </p>
    );
  }
  if (state.ok && okText) {
    return (
      <p role="status" className="rounded-xl bg-ok-50 px-4 py-3 text-sm font-semibold text-ok">
        {okText}
      </p>
    );
  }
  return null;
}

export function Stars({ value, count, size = "sm" }: { value: number; count?: number; size?: "sm" | "md" }) {
  if (!count && !value) return null;
  return (
    <span className={`inline-flex items-center gap-1 font-bold ${size === "md" ? "text-base" : "text-sm"}`}>
      <Star className={`${size === "md" ? "size-5" : "size-4"} fill-orange text-orange`} aria-hidden />
      <span className="num">{value.toFixed(1)}</span>
      {count !== undefined && <span className="font-normal text-ink-soft num">({count})</span>}
    </span>
  );
}
