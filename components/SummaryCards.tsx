import type { LucideIcon } from "lucide-react";

/** Rangée de chiffres clés en tête d'espace (lisible d'un coup d'œil sur mobile). */
export function SummaryCards({ items }: { items: { label: string; value: string | number; Icon: LucideIcon; tone?: "royal" | "orange" | "ok" }[] }) {
  const tones = { royal: "bg-royal-50 text-royal", orange: "bg-orange/15 text-orange-700", ok: "bg-ok-50 text-ok" };
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {items.map(({ label, value, Icon, tone = "royal" }, i) => (
        <div key={label} className={`liquid rounded-[1.4rem] p-4 ${i === 2 ? "col-span-2 lg:col-span-1" : ""}`}>
          <dt className="flex items-center gap-2 text-sm font-bold text-ink-soft">
            <span className={`grid size-8 place-items-center rounded-xl ${tones[tone]}`}><Icon className="size-4" aria-hidden /></span>
            {label}
          </dt>
          <dd className="mt-2 truncate text-2xl font-extrabold num">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
