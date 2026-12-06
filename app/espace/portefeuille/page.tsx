import { Lock, Wallet } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { formatDate } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { history } from "@/lib/services/ledger";
import { userTopUps, userWithdrawals, walletSummary } from "@/lib/services/wallet";
import { formatMAD } from "@/lib/money";
import { WalletForms } from "./WalletForms";
import { bankDetails } from "@/lib/bank";

export const metadata = { title: "Portefeuille" };

export default async function WalletPage() {
  const u = await requireUser();
  const { t, locale } = await getT();
  const db = getDb();
  const w = walletSummary(db, u.id);
  const moves = history(db, u.id, 40);
  const topups = userTopUps(db, u.id).filter((x) => x.status === "PENDING");
  const withdrawals = userWithdrawals(db, u.id).filter((x) => x.status === "PENDING");

  return (
    <div className="grid gap-8">
      <h1 className="text-3xl font-extrabold">{t.wallet.title}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[1.5rem] bg-royal p-6 text-white">
          <p className="flex items-center gap-2 text-sm font-bold text-white/80"><Wallet className="size-4" aria-hidden />{t.wallet.available}</p>
          <p className="mt-2 text-4xl font-extrabold num">{formatMAD(w.available, locale)}</p>
        </div>
        <div className="rounded-[1.5rem] border border-line bg-white p-6">
          <p className="flex items-center gap-2 text-sm font-bold text-ink-soft"><Lock className="size-4" aria-hidden />{t.wallet.held}</p>
          <p className="mt-2 text-4xl font-extrabold text-royal num">{formatMAD(w.held, locale)}</p>
        </div>
      </div>
      {u.role === "CARRIER" && <p className="rounded-xl bg-sand/60 p-4 text-sm">{t.wallet.prepaidNote}</p>}

      {(topups.length > 0 || withdrawals.length > 0) && (
        <ul className="grid gap-2">
          {topups.map((x) => (
            <li key={x.id} className="flex flex-wrap justify-between gap-2 rounded-2xl bg-warn-50 px-4 py-3 text-sm text-warn">
              <span className="font-bold">{t.wallet.topup} <span dir="ltr" className="num">{x.reference}</span></span>
              <span className="num font-bold">{formatMAD(x.amount, locale)}</span>
              <span>{t.wallet.pending}</span>
            </li>
          ))}
          {withdrawals.map((x) => (
            <li key={x.id} className="flex flex-wrap justify-between gap-2 rounded-2xl bg-warn-50 px-4 py-3 text-sm text-warn">
              <span className="font-bold">{t.wallet.withdraw}</span>
              <span className="num font-bold">{formatMAD(x.amount, locale)}</span>
              <span>{t.wallet.pending}</span>
            </li>
          ))}
        </ul>
      )}

      <WalletForms bank={bankDetails()} />

      <section aria-labelledby="mv">
        <h2 id="mv" className="text-lg font-extrabold">{t.wallet.movements}</h2>
        {moves.length === 0 ? (
          <p className="mt-2 text-ink-soft">{t.wallet.noMovements}</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full text-sm">
              <thead className="bg-cream text-start text-ink-soft">
                <tr><th className="px-4 py-2.5 text-start font-bold">{t.space.date}</th><th className="px-4 py-2.5 text-start font-bold">{t.space.reference}</th><th className="px-4 py-2.5 text-start font-bold">{t.wallet.channel}</th><th className="px-4 py-2.5 text-end font-bold">{t.space.price}</th></tr>
              </thead>
              <tbody>
                {moves.map((m) => (
                  <tr key={m.id} className="border-t border-line/70">
                    <td className="px-4 py-2.5 whitespace-nowrap capitalize">{formatDate(m.created_at, locale)}</td>
                    <td className="px-4 py-2.5">{t.wallet.kinds[m.kind as "TOPUP"] ?? m.kind}{m.account === "HELD" && <span className="ms-2 chip bg-royal-50 text-royal">{t.wallet.held}</span>}<span className="ms-2 text-ink-soft num" dir="ltr">{m.memo}</span></td>
                    <td className="px-4 py-2.5 text-ink-soft">{m.ref_type ?? ""}</td>
                    <td className={`px-4 py-2.5 text-end font-bold num ${m.amount < 0 ? "text-bad" : "text-ok"}`} dir="ltr">{m.amount > 0 ? "+" : "−"}{formatMAD(Math.abs(m.amount), locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
