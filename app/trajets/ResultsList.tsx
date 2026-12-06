"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, PackageOpen, SlidersHorizontal, Truck } from "lucide-react";
import { useT } from "@/components/I18nProvider";
import { Stars } from "@/components/ui";
import { fmt } from "@/lib/i18n/fmt";
import { cityName } from "@/lib/cities";
import { formatMAD } from "@/lib/money";

export type ResultTrip = {
  id: string;
  from: string;
  to: string;
  departAt: string;
  arriveAt: string;
  remainingKg: number;
  capacityKg: number;
  pricePerKg: number;
  price: number;
  types: string[];
  vehicle: string | null;
  company: string;
  rating: number;
  ratingCount: number;
  deliveries: number;
  sameDay: boolean;
  dateLabel: string;
  departTime: string;
  arriveTime: string;
  duration: string;
  hour: number;
};

type Sort = "date" | "price" | "rating";
type Slot = "" | "morning" | "afternoon" | "evening";


/** Résultats filtrables instantanément, côté client (aucun rechargement). */
export function ResultsList({ trips, weight }: { trips: ResultTrip[]; weight: number }) {
  const { t, locale } = useT();
  const [sort, setSort] = useState<Sort>("date");
  const [slot, setSlot] = useState<Slot>("");
  const [type, setType] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const maxAll = Math.max(0, ...trips.map((x) => x.price));
  const [maxPrice, setMaxPrice] = useState(maxAll);

  const list = useMemo(() => {
    const out = trips.filter((x) => {
      if (x.price > maxPrice) return false;
      if (type && !x.types.includes(type)) return false;
      if (slot) {
        const h = x.hour;
        if (slot === "morning" && h >= 12) return false;
        if (slot === "afternoon" && (h < 12 || h >= 18)) return false;
        if (slot === "evening" && h < 18) return false;
      }
      return true;
    });
    return out.sort((a, b) =>
      sort === "price" ? a.price - b.price : sort === "rating" ? b.rating - a.rating : Date.parse(a.departAt) - Date.parse(b.departAt),
    );
  }, [trips, sort, slot, type, maxPrice]);

  const reset = () => (setSlot(""), setType(""), setMaxPrice(maxAll));
  const filtered = slot || type || maxPrice < maxAll;

  if (trips.length === 0) {
    return (
      <div className="mt-10 grid place-items-center rounded-[1.75rem] border border-dashed border-sand-300 bg-white px-6 py-16 text-center">
        <PackageOpen className="size-12 text-royal" aria-hidden />
        <p className="mt-4 text-xl font-extrabold">{t.results.none}</p>
        <p className="mt-2 max-w-md text-ink-soft">{t.results.noneHint}</p>
        <Link href="/trajets" className="btn btn-royal mt-6">{t.results.titleAll}</Link>
      </div>
    );
  }

  const chip = (active: boolean) => `chip min-h-10 px-4 border ${active ? "bg-night text-white border-night" : "bg-white border-line hover:border-ink"}`;

  return (
    <div className="mt-4 grid gap-8 lg:grid-cols-[17rem_1fr]">
      {/* Filtres */}
      <aside aria-label={t.results.filters} className="lg:sticky lg:top-24 lg:self-start">
        <div className="flex items-center justify-between lg:hidden">
          <p className="text-ink-soft" aria-live="polite">{list.length === 1 ? t.results.count1 : fmt(t.results.count, { n: list.length })}</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
            <SlidersHorizontal className="size-4" aria-hidden />
            {t.results.filters}
          </button>
        </div>
        <div className={`${showFilters ? "grid" : "hidden"} liquid mt-4 gap-6 rounded-[1.5rem] p-5 lg:mt-0 lg:grid`}>
          <fieldset>
            <legend className="label">{t.results.sort}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["date", "price", "rating"] as Sort[]).map((s) => (
                <button key={s} type="button" className={chip(sort === s)} aria-pressed={sort === s} onClick={() => setSort(s)}>
                  {s === "date" ? t.results.sortDate : s === "price" ? t.results.sortPrice : t.results.sortRating}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="label">{t.trip.depart}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["morning", "afternoon", "evening"] as Slot[]).map((s) => (
                <button key={s} type="button" className={chip(slot === s)} aria-pressed={slot === s} onClick={() => setSlot(slot === s ? "" : s)}>
                  {t.results[s as "morning"]}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="maxp" className="label flex justify-between">
              <span>{t.results.maxPrice}</span>
              <span className="num text-royal">{formatMAD(maxPrice, locale)}</span>
            </label>
            <input id="maxp" type="range" min={0} max={maxAll} step={500} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="mt-3 w-full accent-[var(--color-orange)]" />
          </div>
          <div className="field">
            <label htmlFor="ptype" className="label">{t.results.type}</label>
            <select id="ptype" className="input" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">{t.results.allTypes}</option>
              {Object.entries(t.types).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          {filtered && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>{t.results.reset}</button>
          )}
        </div>
      </aside>

      {/* Tickets */}
      <section aria-label={t.results.titleAll}>
        <p className="hidden text-ink-soft lg:block" aria-live="polite">{list.length === 1 ? t.results.count1 : fmt(t.results.count, { n: list.length })}</p>
        <ul className="mt-3 grid gap-3">
          <AnimatePresence initial={false}>
            {list.map((x) => (
              <motion.li key={x.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                <Ticket x={x} weight={weight} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {list.length === 0 && (
          <div className="mt-4 rounded-2xl bg-white p-8 text-center">
            <p className="font-bold">{t.results.none}</p>
            <button type="button" className="btn btn-ghost btn-sm mt-4" onClick={reset}>{t.results.reset}</button>
          </div>
        )}
      </section>
    </div>
  );
}

function Ticket({ x, weight }: { x: ResultTrip; weight: number }) {
  const { t, locale } = useT();
  const fill = 1 - x.remainingKg / x.capacityKg;
  return (
    <Link
      href={`/trajets/${x.id}?kg=${weight}`}
      className="group grid overflow-hidden rounded-[1.5rem] border border-line bg-white transition-[border-color,box-shadow] hover:border-royal hover:shadow-[0_18px_40px_-28px_rgba(11,59,145,0.6)] sm:grid-cols-[1fr_auto]"
    >
      <div className="p-5">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-bold capitalize">{x.dateLabel}</span>
          {x.sameDay && <span className="chip bg-ok-50 text-ok">{t.results.sameDay}</span>}
        </div>
        {/* Horaires façon billet */}
        <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-3">
          <div>
            <p className="text-2xl font-extrabold num">{x.departTime}</p>
            <p className="text-sm font-semibold text-ink-soft">{cityName(x.from, locale)}</p>
          </div>
          <div className="relative flex items-center" aria-hidden>
            <span className="size-2.5 rounded-full border-2 border-royal bg-white" />
            <span className="h-0.5 flex-1 bg-[repeating-linear-gradient(90deg,var(--color-sand-300)_0_8px,transparent_8px_14px)]" />
            <span className="absolute inset-x-0 -top-5 text-center text-xs font-bold text-ink-soft num">{x.duration}</span>
            <span className="size-2.5 rounded-full bg-orange" />
          </div>
          <div className="text-end">
            <p className="text-2xl font-extrabold num">{x.arriveTime}</p>
            <p className="text-sm font-semibold text-ink-soft">{cityName(x.to, locale)}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <BadgeCheck className="size-4 text-royal" aria-hidden />
            {x.company}
          </span>
          {x.ratingCount > 0 ? <Stars value={x.rating} count={x.ratingCount} /> : <span className="chip bg-royal-50 text-royal">{t.results.newCarrier}</span>}
          {x.vehicle && (
            <span className="inline-flex items-center gap-1.5 text-ink-soft">
              <Truck className="size-4" aria-hidden />
              {x.vehicle}
            </span>
          )}
        </div>
        <div className="mt-3 flex items-center gap-3 text-sm">
          <span className="h-1.5 w-28 overflow-hidden rounded-full bg-sand" aria-hidden>
            <span className="block h-full rounded-full bg-royal" style={{ width: `${Math.max(6, fill * 100)}%` }} />
          </span>
          <span className="font-semibold text-ink-soft num">{fmt(t.results.left, { kg: Math.round(x.remainingKg) })}</span>
        </div>
      </div>
      {/* Talon du billet */}
      <div className="flex items-center justify-between gap-4 border-t border-dashed border-sand-300 bg-cream/60 p-5 sm:w-48 sm:flex-col sm:items-end sm:justify-center sm:border-s sm:border-t-0">
        <div className="sm:text-end">
          <p className="text-2xl font-extrabold text-royal num">{formatMAD(x.price, locale)}</p>
          <p className="text-sm text-ink-soft">{fmt(t.results.priceFor, { kg: weight })}</p>
        </div>
        <span className="btn btn-primary btn-sm group-hover:bg-orange-500">{t.results.book}</span>
      </div>
    </Link>
  );
}
