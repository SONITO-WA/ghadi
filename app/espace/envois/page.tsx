import Link from "next/link";
import { Landmark, PackageOpen, Truck, Wallet } from "lucide-react";
import { SummaryCards } from "@/components/SummaryCards";
import { balance } from "@/lib/services/ledger";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { formatDate } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { clientBookings } from "@/lib/services/bookings";
import { cityName } from "@/lib/cities";
import { formatMAD } from "@/lib/money";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata = { title: "Mes envois" };

export default async function Shipments() {
  const u = await requireUser("CLIENT");
  const { t, locale } = await getT();
  const all = clientBookings(getDb(), u.id);
  const active = all.filter((b) => ["PENDING", "ACCEPTED", "PICKED_UP", "IN_TRANSIT"].includes(b.status));
  const past = all.filter((b) => !active.includes(b));

  if (all.length === 0) {
    return (
      <div className="grid place-items-center rounded-[1.75rem] border border-dashed border-sand-300 bg-white px-6 py-20 text-center">
        <PackageOpen className="size-12 text-royal" aria-hidden />
        <p className="mt-4 text-xl font-extrabold">{t.space.emptyShipments}</p>
        <Link href="/trajets" className="btn btn-primary mt-6">{t.space.emptyShipmentsCta}</Link>
      </div>
    );
  }

  const Row = ({ b }: { b: (typeof all)[number] }) => (
    <li>
      <Link href={`/espace/envois/${b.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl border border-line bg-white p-4 hover:border-royal sm:grid-cols-[7rem_1fr_auto_auto] sm:gap-6">
        <span className="hidden font-extrabold text-ink-soft num sm:block" dir="ltr">{b.reference}</span>
        <span className="min-w-0">
          <span className="block font-extrabold">{cityName(b.from_city, locale)} <span className="text-orange" aria-hidden>{locale === "ar" ? "←" : "→"}</span> {cityName(b.to_city, locale)}</span>
          <span className="block text-sm capitalize text-ink-soft">{formatDate(b.depart_at, locale)} · {b.company_name}</span>
        </span>
        <span className="hidden font-bold num sm:block">{formatMAD(b.price, locale)}</span>
        <StatusBadge status={b.status} t={t} />
      </Link>
    </li>
  );

  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold">{t.space.shipments}</h1>
        <Link href="/trajets" className="btn btn-primary btn-sm">{t.space.newShipment}</Link>
      </div>
      <SummaryCards
        items={[
          { label: t.space.inProgress, value: active.length, Icon: Truck },
          { label: t.space.toPay, value: all.filter((b) => b.payment_status === "AWAITING" && !["CANCELLED", "REFUSED"].includes(b.status)).length, Icon: Landmark, tone: "orange" },
          { label: t.wallet.available, value: formatMAD(balance(getDb(), u.id), locale), Icon: Wallet, tone: "ok" },
        ]}
      />
      {active.length > 0 && (
        <section aria-labelledby="active">
          <h2 id="active" className="text-lg font-extrabold">{t.space.active}</h2>
          <ul className="mt-3 grid gap-2">{active.map((b) => <Row key={b.id} b={b} />)}</ul>
        </section>
      )}
      {past.length > 0 && (
        <section aria-labelledby="past">
          <h2 id="past" className="text-lg font-extrabold">{t.space.history}</h2>
          <ul className="mt-3 grid gap-2">{past.map((b) => <Row key={b.id} b={b} />)}</ul>
        </section>
      )}
    </div>
  );
}
