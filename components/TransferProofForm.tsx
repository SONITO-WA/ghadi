"use client";

import { useActionState, useState } from "react";
import { Check, Copy, Upload } from "lucide-react";
import { useT } from "./I18nProvider";
import { FormMessage, SubmitButton } from "./ui";
import { submitProofAction } from "@/app/espace/actions";

export function CopyField({ label, value, display, copied, strong, disabled }: { label: string; value: string; display?: string; copied: string; strong?: boolean; disabled?: boolean }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-white/80 px-3 py-2">
      <div className="min-w-0">
        <dt className="text-xs font-bold text-ink-soft">{label}</dt>
        <dd className={`truncate num ${strong ? "text-lg font-extrabold text-royal" : "font-bold"}`} dir="ltr">{display ?? value}</dd>
      </div>
      {!disabled && (
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(value).then(() => (setOk(true), setTimeout(() => setOk(false), 1500)))}
          className="grid size-10 shrink-0 place-items-center rounded-xl hover:bg-sand/60"
          aria-label={`${label} : ${ok ? copied : "copier"}`}
        >
          {ok ? <Check className="size-4 text-ok" aria-hidden /> : <Copy className="size-4 text-royal" aria-hidden />}
        </button>
      )}
    </div>
  );
}

export function ProofForm({ paymentId }: { paymentId: string }) {
  const { t } = useT();
  const [state, action] = useActionState(submitProofAction, null);
  const [file, setFile] = useState<string | null>(null);
  return (
    <form action={action} className="mt-4 grid gap-3">
      <input type="hidden" name="paymentId" value={paymentId} />
      <label className="field">
        <span className="label">{t.transfer.channel}</span>
        <select name="channel" className="input" defaultValue="MOBILE_BANKING">
          {(["MOBILE_BANKING", "BANK_TRANSFER", "MOBILE_MONEY", "CASH_AGENCY"] as const).map((c) => (
            <option key={c} value={c}>{t.wallet[c]}</option>
          ))}
        </select>
      </label>
      <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-sand-300 bg-white/60 p-3 hover:border-royal">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sand/70"><Upload className="size-5 text-royal" aria-hidden /></span>
        <span className="min-w-0 text-sm">
          <span className="block font-bold">{t.transfer.proof}</span>
          <span className="block truncate text-ink-soft">{file ?? "JPG, PNG, WebP · 5 Mo"}</span>
        </span>
        <input type="file" name="proof" required accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)} />
      </label>
      <FormMessage state={state} okText={t.transfer.submitted} />
      <SubmitButton className="btn btn-primary">{t.transfer.submit}</SubmitButton>
    </form>
  );
}
