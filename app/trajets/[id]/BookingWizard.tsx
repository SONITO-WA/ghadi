"use client";

import { useActionState, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Banknote, Camera, Landmark, MapPin, ShieldAlert, Wallet } from "lucide-react";
import { useT } from "@/components/I18nProvider";
import { FormMessage, SubmitButton } from "@/components/ui";
import { fmt } from "@/lib/i18n/fmt";
import { formatMAD } from "@/lib/money";
import { bookAction } from "./actions";

type TripLite = { id: string; remainingKg: number; pricePerKg: number; minPrice: number; types: string[] };

/** Réservation en 3 étapes : colis → destinataire → paiement. Un seul formulaire, aucune donnée perdue entre les étapes. */
export function BookingWizard({ trip, initialKg, walletBalance, pickup = "", dropoff = "" }: { trip: TripLite; initialKg: number; walletBalance: number; pickup?: string; dropoff?: string }) {
  const { t, locale } = useT();
  const [step, setStep] = useState(0);
  const [kg, setKg] = useState(initialKg);
  const [type, setType] = useState(trip.types.includes("MEDIUM") ? "MEDIUM" : trip.types[0]);
  const [method, setMethod] = useState<"CASH" | "TRANSFER" | "WALLET">("CASH");
  const [preview, setPreview] = useState<string | null>(null);
  const [state, action] = useActionState(bookAction, null);
  const form = useRef<HTMLFormElement>(null);
  const price = Math.max(trip.minPrice, Math.round((trip.pricePerKg * (kg || 0)) / 100) * 100);
  const steps = [t.book.step1, t.book.step2, t.book.step3];

  const next = () => {
    // Valide uniquement les champs visibles de l'étape courante.
    const fields = form.current?.querySelectorAll<HTMLInputElement>(`[data-step="${step}"] :is(input,select,textarea)`);
    for (const f of fields ?? []) if (!f.reportValidity()) return;
    setStep((s) => s + 1);
  };

  const methods = [
    { id: "CASH" as const, icon: Banknote, title: t.book.cash, desc: t.book.cashD },
    { id: "TRANSFER" as const, icon: Landmark, title: t.book.transfer, desc: t.book.transferD },
    { id: "WALLET" as const, icon: Wallet, title: t.book.wallet, desc: fmt(t.book.walletD, { balance: formatMAD(walletBalance, locale) }), disabled: walletBalance < price },
  ];

  return (
    <form ref={form} action={action} className="overflow-hidden rounded-[1.5rem] border border-line bg-white shadow-[0_30px_60px_-40px_rgba(7,26,62,0.5)]">
      <input type="hidden" name="tripId" value={trip.id} />
      <input type="hidden" name="paymentMethod" value={method} />

      {/* Progression */}
      <ol className="grid grid-cols-3 border-b border-line text-center text-sm font-bold" aria-label="Étapes">
        {steps.map((s, i) => (
          <li key={s} className={`relative py-3 ${i === step ? "text-ink" : "text-ink-soft"}`} aria-current={i === step ? "step" : undefined}>
            <span className="num">{i + 1}.</span> {s}
            <span className={`absolute inset-x-3 bottom-0 h-1 rounded-full ${i <= step ? "bg-orange" : "bg-transparent"}`} aria-hidden />
          </li>
        ))}
      </ol>

      <div className="p-5 sm:p-6">
        {/* Étape 1 : colis */}
        <fieldset data-step="0" hidden={step !== 0} className="grid gap-4">
          <legend className="sr-only">{t.book.step1}</legend>
          <div className="grid grid-cols-2 gap-3">
            <div className="field">
              <label htmlFor="weightKg" className="label">{t.book.weight}</label>
              <input id="weightKg" name="weightKg" type="number" min={0.5} step={0.5} max={trip.remainingKg} required inputMode="decimal" className="input num" value={kg || ""} onChange={(e) => setKg(Number(e.target.value))} />
            </div>
            <div className="field">
              <label htmlFor="parcelType" className="label">{t.book.type}</label>
              <select id="parcelType" name="parcelType" className="input" value={type} onChange={(e) => setType(e.target.value)}>
                {trip.types.map((x) => <option key={x} value={x}>{(t.types as Record<string, string>)[x]}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="description" className="label">{t.book.description}</label>
            <textarea id="description" name="description" rows={2} required maxLength={300} className="input" placeholder={t.book.descriptionHint} />
          </div>
          <div className="field">
            <span className="label">{t.book.photo}</span>
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-sand-300 p-3 hover:border-royal">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className="size-14 rounded-xl object-cover" />
              ) : (
                <span className="grid size-14 place-items-center rounded-xl bg-sand/60"><Camera className="size-6 text-royal" aria-hidden /></span>
              )}
              <span className="text-sm text-ink-soft">{t.book.photoHint}</span>
              <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; setPreview(f ? URL.createObjectURL(f) : null); }} />
            </label>
          </div>
          <p className="flex gap-2 rounded-xl bg-warn-50 p-3 text-sm text-warn"><ShieldAlert className="size-4 shrink-0 mt-0.5" aria-hidden />{t.book.forbidden}</p>
        </fieldset>

        {/* Étape 2 : destinataire */}
        <fieldset data-step="1" hidden={step !== 1} className="grid gap-4">
          <legend className="sr-only">{t.book.step2}</legend>
          <div className="grid gap-3 rounded-2xl bg-cream p-3">
            <label className="field">
              <span className="label flex items-center gap-1.5"><MapPin className="size-4 text-royal" aria-hidden />{t.book.pickup}</span>
              <input name="pickupAddress" defaultValue={pickup} maxLength={200} placeholder={t.book.pickupHint} className="input" />
            </label>
            <label className="field">
              <span className="label flex items-center gap-1.5"><MapPin className="size-4 text-orange" aria-hidden />{t.book.dropoff}</span>
              <input name="dropoffAddress" defaultValue={dropoff} maxLength={200} placeholder={t.book.dropoffHint} className="input" />
            </label>
          </div>
          <div className="field">
            <label htmlFor="recipientName" className="label">{t.book.recipientName}</label>
            <input id="recipientName" name="recipientName" required autoComplete="off" className="input" />
          </div>
          <div className="field">
            <label htmlFor="recipientPhone" className="label">{t.book.recipientPhone}</label>
            <input id="recipientPhone" name="recipientPhone" type="tel" required pattern="[+0-9][0-9 \-]{7,}" placeholder="+212 6 12 34 56 78" className="input num" dir="ltr" />
            <p className="hint">{t.book.recipientHint}</p>
          </div>
        </fieldset>

        {/* Étape 3 : paiement */}
        <fieldset data-step="2" hidden={step !== 2} className="grid gap-3">
          <legend className="label mb-1">{t.book.pay}</legend>
          {methods.map((m) => (
            <label key={m.id} className={`flex items-start gap-3 rounded-2xl border-2 p-4 transition-colors ${method === m.id ? "border-royal bg-royal-50/60" : "border-line"} ${m.disabled ? "opacity-50" : "cursor-pointer hover:border-royal/50"}`}>
              <input type="radio" name="pm" className="mt-1 accent-[var(--color-royal)]" checked={method === m.id} disabled={m.disabled} onChange={() => setMethod(m.id)} />
              <m.icon className="mt-0.5 size-5 shrink-0 text-royal" aria-hidden />
              <span>
                <span className="block font-bold">{m.title}</span>
                <span className="block text-sm text-ink-soft">{m.desc}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {/* Total */}
        <div className="mt-6 flex items-end justify-between border-t border-dashed border-sand-300 pt-4">
          <div>
            <p className="text-sm font-bold text-ink-soft">{t.book.total}</p>
            <p className="text-xs text-ink-soft">{t.book.commissionNote}</p>
          </div>
          <AnimatePresence mode="popLayout">
            <motion.p key={price} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="text-3xl font-extrabold text-royal num">
              {formatMAD(price, locale)}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="mt-4"><FormMessage state={state} /></div>

        <div className="mt-4 flex gap-2">
          {step > 0 && <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)}>{t.book.prev}</button>}
          {step < 2 ? (
            <button type="button" className="btn btn-primary flex-1" onClick={next}>{t.book.next}</button>
          ) : (
            <SubmitButton className="btn btn-primary flex-1">{t.book.confirm}</SubmitButton>
          )}
        </div>
      </div>
    </form>
  );
}
