"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MapPin, Search } from "lucide-react";
import { CITIES } from "@/lib/cities";
import { useT } from "./I18nProvider";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Combobox de ville accessible (clavier + tactile), recherche FR/AR insensible aux accents. */
export function CityPicker({
  label,
  value,
  onChange,
  name,
  exclude,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (slug: string) => void;
  name: string;
  exclude?: string;
  className?: string;
}) {
  const { t, locale } = useT();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const list = useMemo(() => {
    const n = norm(q.trim());
    return CITIES.filter((c) => c.slug !== exclude && (!n || norm(c.fr).includes(n) || c.ar.includes(q.trim())));
  }, [q, exclude]);
  const current = CITIES.find((c) => c.slug === value);

  useEffect(() => {
    if (!open) return;
    setActive(0);
    requestAnimationFrame(() => input.current?.focus());
    const close = (e: MouseEvent) => root.current && !root.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);

  const choose = (slug: string) => {
    onChange(slug);
    setOpen(false);
    setQ("");
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-label={`${label} : ${current ? current[locale] : t.hero.pickCity}`}
        aria-expanded={open}
        aria-controls={`${id}-list`}
        className="group flex w-full min-h-[3.75rem] items-center gap-3 rounded-2xl px-4 py-2 text-start hover:bg-white/60 focus-visible:bg-white/60"
      >
        <MapPin className="size-5 shrink-0 text-royal" aria-hidden />
        <span className="min-w-0">
          <span className="block text-xs font-bold text-ink-soft">{label}</span>
          <span className={`block truncate text-[1.05rem] font-bold ${current ? "text-ink" : "text-ink-soft/70"}`}>
            {current ? current[locale] : t.hero.pickCity}
          </span>
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute start-0 top-full z-30 mt-2 w-[min(20rem,calc(100vw-2.5rem))] overflow-hidden rounded-2xl border border-line bg-white shadow-2xl shadow-night/15"
          >
            <div className="flex items-center gap-2 border-b border-line px-3">
              <Search className="size-4 text-ink-soft" aria-hidden />
              <input
                ref={input}
                value={q}
                onChange={(e) => (setQ(e.target.value), setActive(0))}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => Math.min(a + 1, list.length - 1)));
                  if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)));
                  if (e.key === "Enter" && list[active]) (e.preventDefault(), choose(list[active].slug));
                  if (e.key === "Escape") setOpen(false);
                }}
                role="combobox"
                aria-expanded
                aria-controls={`${id}-list`}
                aria-activedescendant={list[active] ? `${id}-${list[active].slug}` : undefined}
                aria-label={label}
                placeholder={t.hero.pickCity}
                className="h-12 w-full bg-transparent outline-none"
              />
            </div>
            <ul id={`${id}-list`} role="listbox" aria-label={label} className="max-h-72 overflow-auto py-1">
              {list.map((c, i) => (
                <li
                  key={c.slug}
                  id={`${id}-${c.slug}`}
                  role="option"
                  aria-selected={c.slug === value}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(c.slug)}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 ${i === active ? "bg-royal-50" : ""}`}
                >
                  <span className="font-semibold">{locale === "ar" ? c.ar : c.fr}</span>
                  <span className="text-sm text-ink-soft" lang={locale === "ar" ? "fr" : "ar"}>{locale === "ar" ? c.fr : c.ar}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
