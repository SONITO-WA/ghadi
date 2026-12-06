import { Landmark, Clock3, CircleCheck, CircleAlert } from "lucide-react";
import { getT, fmt } from "@/lib/i18n";
import { bankDetails } from "@/lib/bank";
import { formatMAD } from "@/lib/money";
import type { Payment } from "@/lib/services/wallet";
import { CopyField, ProofForm } from "./TransferProofForm";

/** Instructions de virement (RIB GhaDi + référence) et envoi de la preuve. */
export async function TransferPanel({ payment }: { payment: Payment }) {
  const { t, locale } = await getT();
  const bank = bankDetails();
  const amount = formatMAD(payment.amount, locale);

  if (payment.status === "SUCCEEDED") {
    return (
      <p className="flex items-center gap-2 rounded-[1.4rem] bg-ok-50 p-4 font-bold text-ok" role="status">
        <CircleCheck className="size-5" aria-hidden />
        {t.transfer.approved}
      </p>
    );
  }
  if (payment.status === "CANCELLED") return null;

  return (
    <section id="virement" className="liquid scroll-mt-24 rounded-[1.6rem] p-5" aria-labelledby="tr-title">
      <h2 id="tr-title" className="flex items-center gap-2 text-lg font-extrabold">
        <Landmark className="size-5 text-royal" aria-hidden />
        {t.transfer.title}
      </h2>

      {payment.status === "SUBMITTED" ? (
        <p className="mt-3 flex gap-2 rounded-xl bg-royal-50 p-3 text-sm font-semibold text-royal" role="status">
          <Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t.transfer.submitted}
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm text-ink-soft">{fmt(t.transfer.lead, { amount })}</p>
          {payment.status === "REJECTED" && (
            <p className="mt-3 flex gap-2 rounded-xl bg-bad-50 p-3 text-sm font-semibold text-bad" role="alert">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t.transfer.rejected}
            </p>
          )}
          <dl className="mt-4 grid gap-2">
            <CopyField label={t.transfer.amount} value={(payment.amount / 100).toFixed(2)} display={amount} copied={t.transfer.copied} />
            <CopyField label={t.transfer.reference} value={payment.reference} copied={t.transfer.copied} strong />
            <CopyField label={t.transfer.rib} value={bank.rib} copied={t.transfer.copied} disabled={!bank.configured} />
            <div className="flex justify-between gap-3 px-1 text-sm">
              <dt className="text-ink-soft">{t.transfer.holder}</dt>
              <dd className="font-bold">{bank.holder}{bank.bank !== "—" && ` · ${bank.bank}`}</dd>
            </div>
          </dl>
          {!bank.configured && <p className="mt-3 rounded-xl bg-warn-50 p-3 text-sm text-warn">{t.transfer.notConfigured}</p>}
          <p className="mt-3 text-xs text-ink-soft">{t.transfer.apps}</p>
          <ProofForm paymentId={payment.id} />
        </>
      )}
    </section>
  );
}
