"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, CalendarDays, Map as MapIcon, Package, Search } from "lucide-react";
import { motion } from "motion/react";
import { CityPicker } from "./CityPicker";
import { RoadScene } from "./RoadScene";
import { useT } from "./I18nProvider";
import { CITIES } from "@/lib/cities";

/** Hero d'accueil : titre de la charte + barre de recherche instantanée + route animée. */
export function HeroSearch({ initial, visual, badges }: { initial?: { from?: string; to?: string; date?: string; kg?: string }; visual?: React.ReactNode; badges?: React.ReactNode }) {
  const { t, locale } = useT();
  const [from, setFrom] = useState(initial?.from ?? "");
  const [to, setTo] = useState(initial?.to ?? "");
  const [date, setDate] = useState(initial?.date ?? "");
  const [kg, setKg] = useState(initial?.kg ?? "");
  const today = new Date().toISOString().slice(0, 10);
  const progress = (from ? 0.18 : 0) + (to ? 0.62 : 0) + (date ? 0.1 : 0) + (kg ? 0.1 : 0);
  const name = (slug: string) => CITIES.find((c) => c.slug === slug)?.[locale];

  return (
    <section className="relative overflow-hidden pb-[150px] sm:pb-[200px] lg:pb-[210px]">
      {/* halo de marque derrière la photo */}
      <div aria-hidden className="pointer-events-none absolute -top-40 end-[-10%] h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(circle,rgb(11_59_145/0.16),transparent_65%)]" />
      <div className="container-g relative z-10 grid gap-8 pt-8 sm:pt-12 lg:gap-x-12 lg:pt-14 [grid-template-areas:'text'_'search'_'visual'] lg:grid-cols-[1.05fr_0.95fr] lg:[grid-template-areas:'text_visual'_'search_search']">
        <div className="[grid-area:text] lg:self-center lg:pb-24">
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-[14ch] text-[2.55rem] font-extrabold leading-[1.02] text-night sm:text-6xl lg:text-[4.6rem]"
        >
          {t.hero.title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 max-w-lg text-lg text-ink-soft sm:text-xl"
        >
          {t.hero.lead}
        </motion.p>
        {badges}
        </div>

        {visual && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="[grid-area:visual]"
          >
            {visual}
          </motion.div>
        )}

        <div className="[grid-area:search] relative z-20 lg:-mt-28">
        <motion.form
          action="/trajets"
          method="get"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="liquid grid gap-1 rounded-[1.9rem] p-2 md:grid-cols-[1fr_auto_1fr] md:items-center xl:grid-cols-[1fr_auto_1fr_1fr_0.8fr_auto]"
          role="search"
        >
          <CityPicker name="from" label={t.hero.from} value={from} onChange={setFrom} exclude={to} />
          <button
            type="button"
            onClick={() => (setFrom(to), setTo(from))}
            className="mx-auto -my-3 z-10 grid size-10 place-items-center rounded-full border border-line bg-white text-royal shadow-sm hover:rotate-180 transition-transform duration-300 md:my-0"
            aria-label={t.hero.swap}
          >
            <ArrowLeftRight className="size-4 rotate-90 md:rotate-0" aria-hidden />
          </button>
          <CityPicker name="to" label={t.hero.to} value={to} onChange={setTo} exclude={from} />
          <label className="flex min-h-[3.75rem] items-center gap-3 rounded-2xl px-4 py-2 hover:bg-white/60 xl:border-s xl:border-white/80 xl:rounded-none">
            <CalendarDays className="size-5 shrink-0 text-royal" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-ink-soft">{t.hero.date}</span>
              <input suppressHydrationWarning type="date" name="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-transparent text-[1.05rem] font-bold outline-none" aria-label={t.hero.date} />
            </span>
          </label>
          <label className="flex min-h-[3.75rem] items-center gap-3 rounded-2xl px-4 py-2 hover:bg-white/60 xl:border-s xl:border-white/80 xl:rounded-none">
            <Package className="size-5 shrink-0 text-royal" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-ink-soft">{t.hero.weight}</span>
              <span className="flex items-baseline gap-1">
                <input type="number" name="kg" min={1} max={20000} inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="10" className="w-full min-w-0 bg-transparent text-[1.05rem] font-bold outline-none num" aria-label={t.hero.weight} />
                <span className="text-sm font-bold text-ink-soft">{t.hero.kg}</span>
              </span>
            </span>
          </label>
          <button type="submit" className="btn btn-primary h-14 px-7 text-base xl:ms-1">
            <Search className="size-5" aria-hidden />
            {t.hero.cta}
          </button>
        </motion.form>
        <p className="mt-3 flex flex-wrap items-center gap-2 ps-2 text-sm text-ink-soft">
          {t.hero.orMap}
          <Link href="/carte" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/80 px-3 font-bold text-royal shadow-sm hover:bg-white">
            <MapIcon className="size-4" aria-hidden />
            {t.hero.mapCta}
          </Link>
        </p>
        </div>
      </div>

      <RoadScene progress={progress} fromLabel={from ? name(from) : undefined} toLabel={to ? name(to) : undefined} />

      {/* Slogan posé du côté où la route est haute, pour ne jamais croiser le colis. */}
      <div className="absolute bottom-6 end-8 z-10 hidden sm:block">
        <p className="text-2xl font-extrabold leading-tight" dir="ltr">
          <span className="text-royal">{t.brand.slogan1}</span>
          <br />
          <span className="text-orange-700">{t.brand.slogan2}</span>
        </p>
      </div>
    </section>
  );
}
