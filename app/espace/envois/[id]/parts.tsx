"use client";

import { useState } from "react";
import { Check, Copy, KeyRound, MessageCircle, Star } from "lucide-react";
import { useT } from "@/components/I18nProvider";

/** Carte du code de livraison : grands chiffres, copie, partage WhatsApp vers le destinataire. */
export function CodeCard({ code, shareText, phone }: { code: string; shareText: string; phone: string }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const wa = `https://wa.me/${phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(shareText)}`;
  return (
    <section className="rounded-[1.5rem] bg-night p-6 text-white" aria-labelledby="code">
      <h2 id="code" className="flex items-center gap-2 font-extrabold"><KeyRound className="size-5 text-orange" aria-hidden />{t.shipment.code}</h2>
      <p className="mt-4 flex justify-between gap-1.5" dir="ltr" aria-label={code.split("").join(" ")}>
        {code.split("").map((d, i) => (
          <span key={i} className="grid h-14 flex-1 place-items-center rounded-xl bg-white/10 text-3xl font-extrabold num">{d}</span>
        ))}
      </p>
      <p className="mt-4 text-sm text-white/70">{t.shipment.codeHint}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-sm bg-white/10 text-white hover:bg-white/20" onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true))}>
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? t.common.copied : t.common.copy}
        </button>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-primary">
          <MessageCircle className="size-4" aria-hidden />
          WhatsApp
        </a>
      </div>
    </section>
  );
}

export function RatingInput() {
  const [v, setV] = useState(5);
  return (
    <fieldset>
      <legend className="sr-only">Note</legend>
      <input type="hidden" name="rating" value={v} />
      <div className="flex gap-1" role="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={v === n} aria-label={`${n}/5`} onClick={() => setV(n)} className="grid size-11 place-items-center rounded-xl hover:bg-sand/60">
            <Star className={`size-8 transition-transform ${n <= v ? "fill-orange text-orange scale-100" : "text-sand-300 scale-90"}`} aria-hidden />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
