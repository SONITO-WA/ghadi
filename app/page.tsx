import Link from "next/link";
import { BadgeCheck, KeyRound, Lock, ShieldCheck, Star, Truck } from "lucide-react";
import { getT, fmt } from "@/lib/i18n";
import { formatDate, formatTime } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { all, nowIso, one } from "@/lib/db";
import { popularRoutes } from "@/lib/services/trips";
import { cityName, CITIES } from "@/lib/cities";
import { formatMAD } from "@/lib/money";
import { HeroSearch } from "@/components/HeroSearch";
import { Photo } from "@/components/Photo";
import { MapLazy } from "@/components/MapLazy";

export default async function Home() {
  const { t, locale } = await getT();
  const db = getDb();
  const routes = popularRoutes(db, 6);
  const mapRoutes = popularRoutes(db, 60);
  const s = one<{ carriers: number; deliveries: number; rating: number }>(
    db,
    `SELECT (SELECT COUNT(*) FROM carrier_profiles WHERE verification = 'VERIFIED') AS carriers,
            (SELECT COUNT(*) FROM bookings WHERE status = 'DELIVERED') AS deliveries,
            (SELECT ROUND(AVG(rating), 1) FROM reviews) AS rating`,
  )!;
  // Vrai prochain départ, affiché sur la carte flottante du hero
  const next = one<{ id: string; from_city: string; to_city: string; depart_at: string; remaining_kg: number; price_per_kg: number; company_name: string }>(
    db,
    `SELECT t.id, t.from_city, t.to_city, t.depart_at, t.remaining_kg, t.price_per_kg, c.company_name FROM trips t
     JOIN carrier_profiles c ON c.user_id = t.carrier_id WHERE t.status = 'OPEN' AND t.depart_at > ? AND c.verification = 'VERIFIED'
     ORDER BY t.depart_at LIMIT 1`,
    nowIso(),
  );
  const reviews = all<{ rating: number; comment: string; name: string; from_city: string; to_city: string }>(
    db,
    `SELECT r.rating, r.comment, u.name, t.from_city, t.to_city FROM reviews r JOIN users u ON u.id = r.client_id
     JOIN bookings b ON b.id = r.booking_id JOIN trips t ON t.id = b.trip_id WHERE r.comment IS NOT NULL ORDER BY r.created_at DESC LIMIT 3`,
  );
  const arrow = locale === "ar" ? "←" : "→";

  const visual = (
    <Photo name="hero" alt={t.hero.title} priority sizes="(min-width: 1024px) 46vw, 100vw" className="h-[19rem] rounded-[2.25rem] sm:h-[26rem] lg:h-[34rem]" position="center 70%">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgb(7_26_62/0.55))]" aria-hidden />
      {next && (
        <Link href={`/trajets/${next.id}`} className="liquid absolute start-4 top-4 max-w-[17rem] rounded-[1.4rem] p-4 sm:start-6 sm:top-6">
          <span className="block text-xs font-bold text-ink-soft">{t.hero.nextTrip}</span>
          <span className="mt-0.5 block text-lg font-extrabold leading-tight">
            {cityName(next.from_city, locale)} <span className="text-orange">{arrow}</span> {cityName(next.to_city, locale)}
          </span>
          <span className="mt-1 block text-sm capitalize text-ink-soft">
            {formatDate(next.depart_at, locale)} · {formatTime(next.depart_at, locale)}
          </span>
          <span className="mt-2 flex flex-wrap gap-1.5">
            <span className="chip bg-royal text-white num">{fmt(t.hero.free, { kg: Math.round(next.remaining_kg) })}</span>
            <span className="chip bg-white/80 text-royal num">{fmt(t.hero.perKg, { price: formatMAD(next.price_per_kg, locale) })}</span>
          </span>
        </Link>
      )}
      <div className="liquid-dark absolute bottom-4 end-4 rounded-[1.4rem] p-4 sm:bottom-6 sm:end-6" aria-hidden>
        <span className="flex items-center gap-1.5 text-xs font-bold text-white/80"><KeyRound className="size-3.5 text-orange" />{t.hero.codeCard}</span>
        <span className="mt-2 flex gap-1" dir="ltr">
          {"482913".split("").map((d, i) => (
            <span key={i} className="grid h-9 w-7 place-items-center rounded-lg bg-white/12 text-lg font-extrabold num">{d}</span>
          ))}
        </span>
      </div>
      <a href="/aide#credits" className="absolute bottom-2 start-4 text-[10px] text-white/70 hover:text-white">Photo : Bernd Dittrich / Unsplash</a>
    </Photo>
  );

  const badges = (
    <ul className="mt-6 flex flex-wrap gap-2 text-sm font-bold">
      {[
        [BadgeCheck, t.hero.badge1],
        [ShieldCheck, t.hero.badge2],
        [KeyRound, t.hero.badge3],
      ].map(([Icon, label]) => {
        const I = Icon as typeof Lock;
        return (
          <li key={label as string} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-3 py-1.5">
            <I className="size-4 text-royal" aria-hidden />
            {label as string}
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <HeroSearch visual={visual} badges={badges} />

      {routes.length === 0 ? (
        <section className="container-g py-14" aria-labelledby="empty">
          <div className="liquid flex flex-col items-start gap-4 rounded-[2rem] p-7 sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div className="max-w-xl">
              <h2 id="empty" className="text-2xl font-extrabold sm:text-3xl">{t.hero.emptyTitle}</h2>
              <p className="mt-2 text-ink-soft">{t.hero.emptyLead}</p>
            </div>
            <Link href="/inscription?role=CARRIER" className="btn btn-primary h-14 px-7">{t.hero.emptyCta}</Link>
          </div>
        </section>
      ) : (
        <>
      {/* Trajets du moment */}
      <section className="container-g py-12" aria-labelledby="popular">
        <h2 id="popular" className="text-2xl font-extrabold sm:text-3xl">{t.hero.popular}</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {routes.map((r) => (
            <li key={`${r.from_city}-${r.to_city}`}>
              <Link
                href={`/trajets?from=${r.from_city}&to=${r.to_city}`}
                className="group flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-line bg-white px-5 py-4 transition-[border-color,transform] hover:-translate-y-0.5 hover:border-royal"
              >
                <span>
                  <span className="flex flex-wrap items-center gap-x-2 text-lg font-extrabold">
                    {cityName(r.from_city, locale)}
                    <svg width="34" height="10" viewBox="0 0 34 10" className="text-orange rtl:-scale-x-100" aria-hidden>
                      <path d="M1 5 H29 M25 1 L31 5 L25 9" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {cityName(r.to_city, locale)}
                  </span>
                  <span className="mt-0.5 block text-sm text-ink-soft">{fmt(t.hero.tripsCount, { n: r.trips })}</span>
                </span>
                <span className="chip bg-royal-50 text-royal num">{fmt(t.hero.perKg, { price: formatMAD(r.min_price_kg, locale) })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Carte des trajets */}
      <section className="container-g pb-16" aria-labelledby="map">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="map" className="text-2xl font-extrabold sm:text-3xl">{t.map.title}</h2>
            <p className="mt-2 max-w-xl text-ink-soft">{t.map.lead}</p>
          </div>
          <p className="chip border border-line bg-white num">{fmt(t.map.routes, { n: mapRoutes.length })}</p>
        </div>
        <div className="mt-6 rounded-[2rem] border border-line bg-white p-2 shadow-[0_30px_60px_-40px_rgba(7,26,62,0.45)]">
          <MapLazy routes={mapRoutes.map((r) => ({ from: r.from_city, to: r.to_city, trips: r.trips, label: fmt(t.map.departures, { n: r.trips }) }))} height={480} />
        </div>
      </section>

      {/* Chiffres réels de la plateforme (affichés seulement quand il y a de l'activité) */}
      {s.deliveries > 0 && <section className="container-g pb-4" aria-label="GhaDi en chiffres">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.5rem] border border-line bg-line sm:grid-cols-4">
          {[
            [s.carriers, t.stats.carriers],
            [s.deliveries, t.stats.deliveries],
            [`${s.rating ?? "—"}/5`, t.stats.rating],
            [CITIES.length, t.stats.cities],
          ].map(([v, l]) => (
            <div key={String(l)} className="bg-white px-5 py-6">
              <dt className="text-sm text-ink-soft">{l}</dt>
              <dd className="mt-1 text-3xl font-extrabold text-royal num">{v}</dd>
            </div>
          ))}
        </dl>
      </section>}

        </>
      )}

      {/* Comment ça marche : vraie séquence en 3 étapes */}
      <section id="comment" className="container-g scroll-mt-24 py-20" aria-labelledby="how">
        <h2 id="how" className="max-w-xl text-3xl font-extrabold sm:text-4xl">{t.how.title}</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            [t.how.s1t, t.how.s1d],
            [t.how.s2t, t.how.s2d],
            [t.how.s3t, t.how.s3d],
          ].map(([title, desc], i) => (
            <li key={title}>
              <span className="grid size-12 place-items-center rounded-[0.9rem] bg-royal text-xl font-extrabold text-white" aria-hidden>{i + 1}</span>
              <h3 className="mt-4 text-xl font-extrabold">{title}</h3>
              <p className="mt-2 text-ink-soft">{desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Confiance & sécurité */}
      <section className="bg-night py-20 text-white" aria-labelledby="trust">
        <div className="container-g grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h2 id="trust" className="max-w-lg text-3xl font-extrabold sm:text-4xl">{t.trust.title}</h2>
            <ul className="mt-10 grid gap-7 sm:grid-cols-2">
              {[
                [BadgeCheck, t.trust.t1, t.trust.d1],
                [Lock, t.trust.t2, t.trust.d2],
                [KeyRound, t.trust.t3, t.trust.d3],
                [Star, t.trust.t4, t.trust.d4],
              ].map(([Icon, title, d]) => {
                const I = Icon as typeof Lock;
                return (
                  <li key={title as string}>
                    <I className="size-7 text-orange" aria-hidden />
                    <h3 className="mt-3 text-lg font-bold">{title as string}</h3>
                    <p className="mt-1 text-white/70">{d as string}</p>
                  </li>
                );
              })}
            </ul>
          </div>
          <Photo name="handover" alt={t.trust.t3} className="aspect-[4/3] w-full rounded-[2rem]" position="center 30%">
            <div className="liquid-dark absolute bottom-4 start-4 end-4 flex items-center justify-between gap-3 rounded-[1.3rem] p-4 sm:start-auto sm:w-72">
              <span className="text-sm font-bold">{t.trust.t3}</span>
              <span className="chip bg-ok text-white">{t.status.DELIVERED}</span>
            </div>
          </Photo>
        </div>
      </section>

      {/* Avis réels */}
      {reviews.length > 0 && (
        <section className="container-g py-20" aria-labelledby="reviews">
          <h2 id="reviews" className="text-2xl font-extrabold sm:text-3xl">{t.trip.reviews}</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.map((r, i) => (
              <li key={i} className="rounded-[1.5rem] bg-sand/60 p-6">
                <p className="flex gap-0.5 text-orange" aria-label={`${r.rating}/5`}>
                  {Array.from({ length: r.rating }).map((_, k) => <Star key={k} className="size-4 fill-current" aria-hidden />)}
                </p>
                <blockquote className="mt-3 text-[1.05rem] leading-relaxed">{r.comment}</blockquote>
                <p className="mt-4 text-sm font-bold">
                  {r.name.split(" ")[0]}
                  <span className="font-normal text-ink-soft"> — {cityName(r.from_city, locale)} / {cityName(r.to_city, locale)}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Appel aux transporteurs */}
      <section className="container-g pb-24" aria-labelledby="carriers">
        <div className="relative overflow-hidden rounded-[2.25rem] text-white">
          <Photo name="carrier" alt={t.carrierCta.title} sizes="100vw" className="absolute inset-0" position="center 60%" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(7_26_62/0.92)_0%,rgb(7_26_62/0.7)_45%,rgb(7_26_62/0.1)_100%)] rtl:bg-[linear-gradient(270deg,rgb(7_26_62/0.92)_0%,rgb(7_26_62/0.7)_45%,rgb(7_26_62/0.1)_100%)]" aria-hidden />
          <div className="relative max-w-xl p-7 sm:p-12 lg:p-16">
            <Truck className="size-9 text-orange" aria-hidden />
            <h2 id="carriers" className="mt-4 text-3xl font-extrabold sm:text-4xl">{t.carrierCta.title}</h2>
            <p className="mt-4 text-lg text-white/85">{t.carrierCta.lead}</p>
            <ul className="mt-6 grid gap-2 font-semibold">
              {[t.carrierCta.p1, t.carrierCta.p2, t.carrierCta.p3].map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <BadgeCheck className="size-5 text-orange" aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
            <Link href="/inscription?role=CARRIER" className="btn btn-primary mt-8 h-14 px-7 text-base">{t.carrierCta.cta}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
