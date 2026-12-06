"use client";

import { useState } from "react";
import { ArrowLeftRight, CalendarDays, Package, Search } from "lucide-react";
import { CityPicker } from "@/components/CityPicker";
import { useT } from "@/components/I18nProvider";

/** Barre de recherche compacte (page résultats). */
export function SearchBar({ initial }: { initial: { from: string; to: string; date: string; kg: string } }) {
  const { t } = useT();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action="/trajets" method="get" role="search" aria-label={t.results.modify} className="liquid grid gap-1 rounded-[1.6rem] p-1.5 md:grid-cols-[1fr_auto_1fr_0.8fr_0.5fr_auto] md:items-center">
      <CityPicker name="from" label={t.hero.from} value={from} onChange={setFrom} exclude={to} />
      <button type="button" onClick={() => (setFrom(to), setTo(from))} className="mx-auto grid size-9 place-items-center rounded-full border border-line text-royal hover:bg-cream" aria-label={t.hero.swap}>
        <ArrowLeftRight className="size-4 rotate-90 md:rotate-0" aria-hidden />
      </button>
      <CityPicker name="to" label={t.hero.to} value={to} onChange={setTo} exclude={from} />
      <label className="flex min-h-[3.75rem] items-center gap-3 rounded-2xl px-4 hover:bg-cream">
        <CalendarDays className="size-5 shrink-0 text-royal" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold text-ink-soft">{t.hero.date}</span>
          <input suppressHydrationWarning type="date" name="date" min={today} defaultValue={initial.date} className="w-full bg-transparent font-bold outline-none" />
        </span>
      </label>
      <label className="flex min-h-[3.75rem] items-center gap-3 rounded-2xl px-4 hover:bg-cream">
        <Package className="size-5 shrink-0 text-royal" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold text-ink-soft">{t.hero.weight} ({t.hero.kg})</span>
          <input type="number" name="kg" min={1} inputMode="decimal" defaultValue={initial.kg} placeholder="10" className="w-full bg-transparent font-bold outline-none num" />
        </span>
      </label>
      <button className="btn btn-primary h-13 px-6">
        <Search className="size-5" aria-hidden />
        <span className="md:sr-only lg:not-sr-only">{t.hero.cta}</span>
      </button>
    </form>
  );
}
