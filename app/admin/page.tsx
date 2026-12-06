import Link from "next/link";
import { getT, fmt } from "@/lib/i18n";
import { getDb } from "@/lib/db/server";
import { stats } from "@/lib/services/admin";
import { cityName } from "@/lib/cities";
import { formatMAD } from "@/lib/money";

export const metadata = { title: "Back-office" };

const STATUS_COLORS: Record<string, string> = { PENDING: "#9A5B00", ACCEPTED: "#10409A", PICKED_UP: "#0B3B91", IN_TRANSIT: "#F47B20", DELIVERED: "#137A4B", REFUSED: "#B42318", CANCELLED: "#8A93A6" };

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const days = p === "7" ? 7 : p === "90" ? 90 : 30;
  const { t, locale } = await getT();
  const to = new Date(Date.now() + 86400000);
  const from = new Date(Date.now() - days * 86400000);
  const s = stats(getDb(), from.toISOString(), to.toISOString());
  const k = s.kpis;

  // Série complète jour par jour (jours sans réservation = 0)
  const series: { day: string; n: number }[] = [];
  for (let d = new Date(from); d <= new Date(); d.setDate(d.getDate() + 1)) {
    const key = d.toISOString().slice(0, 10);
    series.push({ day: key, n: s.perDay.find((x) => x.day === key)?.bookings ?? 0 });
  }
  const maxN = Math.max(1, ...series.map((x) => x.n));
  const W = 640, H = 180;
  const bw = W / series.length;
  const maxRoute = Math.max(1, ...s.routes.map((r) => r.bookings));
  const totalStatus = s.byStatus.reduce((a, b) => a + b.n, 0) || 1;

  const kpis: [string, string | number, string?][] = [
    [t.admin.kBookings, k.bookings],
    [t.admin.kDelivered, k.delivered],
    [t.admin.kGmv, formatMAD(k.gmv, locale)],
    [t.admin.kCommissions, formatMAD(k.commissions, locale)],
    [t.admin.kSubs, formatMAD(k.subscriptionRevenue, locale)],
    [t.admin.kEscrow, formatMAD(k.escrow, locale)],
    [t.admin.kTrips, k.trips],
    [t.admin.kKg, Math.round(k.kgMoved)],
    [t.admin.kUsers, k.users],
    [t.admin.kCarriers, k.carriers],
  ];

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold">{t.admin.dashboard}</h1>
        <nav aria-label={t.admin.period} className="flex gap-1 rounded-full border border-line bg-white p-1">
          {(["7", "30", "90"] as const).map((d) => (
            <Link key={d} href={`/admin?p=${d}`} aria-current={String(days) === d ? "page" : undefined} className={`rounded-full px-4 py-2 text-sm font-bold ${String(days) === d ? "bg-night text-white" : "hover:bg-cream"}`}>
              {t.admin[`d${d}` as "d7"]}
            </Link>
          ))}
        </nav>
      </div>

      {k.pendingCarriers > 0 && (
        <Link href="/admin/utilisateurs?role=CARRIER" className="rounded-2xl bg-warn-50 px-5 py-4 font-bold text-warn hover:underline">
          {fmt(t.admin.toVerify, { n: k.pendingCarriers })}
        </Link>
      )}

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.5rem] border border-line bg-line xl:grid-cols-5">
        {kpis.map(([label, v]) => (
          <div key={label} className="bg-white p-5">
            <dt className="text-sm text-ink-soft">{label}</dt>
            <dd className="mt-1 text-2xl font-extrabold text-night num">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-[1.5rem] border border-line bg-white p-6" aria-labelledby="perday">
          <h2 id="perday" className="font-extrabold">{t.admin.perDay}</h2>
          <svg viewBox={`0 0 ${W} ${H + 24}`} className="mt-4 w-full" role="img" aria-label={t.admin.perDay}>
            {[0.25, 0.5, 0.75, 1].map((g) => (
              <line key={g} x1="0" x2={W} y1={H - g * H} y2={H - g * H} stroke="#EADFD2" strokeDasharray="3 5" />
            ))}
            {series.map((x, i) => {
              const h = (x.n / maxN) * (H - 10);
              return (
                <g key={x.day}>
                  <rect x={i * bw + bw * 0.18} y={H - h} width={bw * 0.64} height={Math.max(h, x.n ? 2 : 0)} rx={Math.min(4, bw * 0.3)} fill={i === series.length - 1 ? "#F47B20" : "#0B3B91"}>
                    <title>{`${x.day} : ${x.n}`}</title>
                  </rect>
                </g>
              );
            })}
            <text x="0" y={H + 18} fontSize="12" fill="#3D4A66">{series[0]?.day.slice(5)}</text>
            <text x={W} y={H + 18} fontSize="12" fill="#3D4A66" textAnchor="end">{series.at(-1)?.day.slice(5)}</text>
            <text x="4" y="12" fontSize="12" fill="#3D4A66">{maxN}</text>
          </svg>
        </section>

        <section className="rounded-[1.5rem] border border-line bg-white p-6" aria-labelledby="bystatus">
          <h2 id="bystatus" className="font-extrabold">{t.admin.byStatus}</h2>
          <div className="mt-4 flex h-4 overflow-hidden rounded-full" aria-hidden>
            {s.byStatus.map((x) => <span key={x.status} style={{ width: `${(x.n / totalStatus) * 100}%`, background: STATUS_COLORS[x.status] }} />)}
          </div>
          <ul className="mt-4 grid gap-2 text-sm">
            {s.byStatus.map((x) => (
              <li key={x.status} className="flex items-center justify-between">
                <span className="flex items-center gap-2"><span className="size-3 rounded" style={{ background: STATUS_COLORS[x.status] }} aria-hidden />{t.status[x.status as "PENDING"]}</span>
                <span className="font-bold num">{x.n}</span>
              </li>
            ))}
          </ul>
          <h3 className="mt-6 font-extrabold">{t.admin.byPayment}</h3>
          <ul className="mt-2 grid gap-1 text-sm">
            {s.byPayment.map((x) => (
              <li key={x.payment_method} className="flex justify-between"><span>{t.payment[x.payment_method as "CASH"]}</span><span className="font-bold num">{x.n}</span></li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-[1.5rem] border border-line bg-white p-6" aria-labelledby="routes">
        <h2 id="routes" className="font-extrabold">{t.admin.topRoutes}</h2>
        <ul className="mt-4 grid gap-3">
          {s.routes.map((r) => (
            <li key={`${r.from_city}-${r.to_city}`} className="grid grid-cols-[11rem_1fr_3rem] items-center gap-3 text-sm sm:grid-cols-[14rem_1fr_3rem]">
              <span className="truncate font-bold">{cityName(r.from_city, locale)} → {cityName(r.to_city, locale)}</span>
              <span className="h-3 overflow-hidden rounded-full bg-sand"><span className="block h-full rounded-full bg-royal" style={{ width: `${(r.bookings / maxRoute) * 100}%` }} /></span>
              <span className="text-end font-bold num">{r.bookings}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
