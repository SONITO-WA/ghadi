"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { animate, useMotionValue, useReducedMotion } from "motion/react";

/**
 * La route de la charte (visuel promo) : bande sable, pointillés blancs, et le colis GhaDi qui roule dessus.
 * `progress` (0→1) déplace le colis le long de la route ; il avance quand l'utilisateur choisit ses villes.
 */
export function RoadScene({ progress, fromLabel, toLabel }: { progress: number; fromLabel?: string; toLabel?: string }) {
  const path = useRef<SVGPathElement>(null);
  const parcel = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const p = useMotionValue(0.06);
  const reduce = useReducedMotion();

  useEffect(() => {
    const place = (v: number) => {
      const el = path.current;
      const box = wrap.current;
      const pc = parcel.current;
      if (!el || !box || !pc) return;
      const L = el.getTotalLength();
      const pt = el.getPointAtLength(L * v);
      const pt2 = el.getPointAtLength(Math.min(L, L * v + 4));
      const angle = (Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180) / Math.PI;
      const sx = box.clientWidth / 1440;
      const sy = box.clientHeight / 360;
      const rtl = document.documentElement.dir === "rtl";
      const x = rtl ? box.clientWidth - pt.x * sx : pt.x * sx;
      pc.style.transform = `translate(${x}px, ${pt.y * sy}px) translate(-50%, -62%) rotate(${(rtl ? -angle : angle) * 0.5}deg)`;
    };
    place(p.get());
    const unsub = p.on("change", place);
    const ro = new ResizeObserver(() => place(p.get()));
    if (wrap.current) ro.observe(wrap.current);
    return () => (unsub(), ro.disconnect());
  }, [p]);

  useEffect(() => {
    const target = 0.06 + progress * 0.84;
    if (reduce) p.set(target);
    else animate(p, target, { duration: 1.4, ease: [0.22, 1, 0.36, 1] });
  }, [progress, p, reduce]);

  return (
    <div ref={wrap} className="pointer-events-none absolute inset-x-0 bottom-0 h-[160px] sm:h-[220px] lg:h-[250px]" aria-hidden>
      <svg viewBox="0 0 1440 360" preserveAspectRatio="none" className="absolute inset-0 h-full w-full rtl:-scale-x-100">
        <path d="M-40 330 C 260 330, 420 210, 720 220 S 1180 120, 1480 60" fill="none" stroke="var(--color-sand)" strokeWidth="96" strokeLinecap="round" />
        <path d="M-40 330 C 260 330, 420 210, 720 220 S 1180 120, 1480 60" fill="none" stroke="var(--color-sand-300)" strokeWidth="2" strokeLinecap="round" opacity="0.6" transform="translate(0 46)" />
        <path ref={path} d="M-40 330 C 260 330, 420 210, 720 220 S 1180 120, 1480 60" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" className="road-dash" vectorEffect="non-scaling-stroke" />
      </svg>
      {fromLabel && (
        <span className="absolute bottom-[34%] start-[6%] rounded-full bg-night px-3 py-1 text-sm font-bold text-white shadow-lg">{fromLabel}</span>
      )}
      {toLabel && (
        <span className="absolute top-[4%] end-[5%] rounded-full bg-orange px-3 py-1 text-sm font-bold text-night shadow-lg">{toLabel}</span>
      )}
      <div ref={parcel} className="absolute will-change-transform" style={{ left: 0, top: 0 }}>
        <div className="motion-safe:animate-[bob_2.4s_ease-in-out_infinite]">
          <Image src="/brand/ghadi-mark.png" alt="" width={528} height={363} className="h-auto w-[72px] sm:w-[92px] drop-shadow-[0_14px_14px_rgba(7,26,62,0.28)]" />
        </div>
      </div>
      <style>{`@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
    </div>
  );
}
