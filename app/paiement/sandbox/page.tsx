import { notFound, redirect } from "next/navigation";
import { CreditCard, ShieldCheck } from "lucide-react";
import { getT, fmt } from "@/lib/i18n";
import { getDb } from "@/lib/db/server";
import { requireUser } from "@/lib/session";
import { completePayment, failPayment, getPayment } from "@/lib/services/wallet";
import { formatMAD } from "@/lib/money";
import { SubmitButton } from "@/components/ui";

export const metadata = { title: "Paiement" };

const backTo = (purpose: string, refId: string) =>
  purpose === "BOOKING" ? `/espace/envois/${refId}?nouveau=1` : purpose === "SUBSCRIPTION" ? "/espace/abonnement?ok=1" : "/espace/portefeuille";

/** Passerelle carte de démonstration (aucun débit réel). Remplacée par Stripe / CMI quand les clés sont définies. */
export default async function Sandbox({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const user = await requireUser();
  const { t, locale } = await getT();
  const pay = p ? getPayment(getDb(), p) : undefined;
  if (!pay || pay.user_id !== user.id || pay.provider !== "sandbox") notFound();
  if (pay.status !== "PENDING") redirect(backTo(pay.purpose, pay.ref_id));

  async function confirm() {
    "use server";
    const u = await requireUser();
    const cur = getPayment(getDb(), pay!.id);
    if (!cur || cur.user_id !== u.id) return;
    completePayment(getDb(), cur.id, `sandbox_${Date.now()}`);
    redirect(backTo(cur.purpose, cur.ref_id));
  }
  async function cancel() {
    "use server";
    const u = await requireUser();
    const cur = getPayment(getDb(), pay!.id);
    if (!cur || cur.user_id !== u.id) return;
    failPayment(getDb(), cur.id);
    redirect(cur.purpose === "BOOKING" ? `/espace/envois/${cur.ref_id}` : backTo(cur.purpose, cur.ref_id));
  }

  return (
    <div className="container-g grid max-w-lg gap-6 py-12">
      <h1 className="flex items-center gap-3 text-3xl font-extrabold"><ShieldCheck className="size-8 text-ok" aria-hidden />{t.payPage.title}</h1>
      <p className="rounded-xl bg-royal-50 p-4 text-sm text-royal">{t.payPage.sandbox}</p>
      <form action={confirm} className="grid gap-4 rounded-[1.5rem] border border-line bg-white p-6">
        <label className="field"><span className="label">{t.payPage.holder}</span><input className="input" defaultValue={user.name} autoComplete="off" /></label>
        <label className="field"><span className="label">{t.payPage.card}</span>
          <span className="relative"><CreditCard className="absolute top-3.5 start-3 size-5 text-ink-soft" aria-hidden /><input className="input ps-11 num" defaultValue="4242 4242 4242 4242" readOnly dir="ltr" /></span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="field"><span className="label">{t.payPage.expiry}</span><input className="input num" defaultValue="12/29" readOnly dir="ltr" /></label>
          <label className="field"><span className="label">{t.payPage.cvc}</span><input className="input num" defaultValue="123" readOnly dir="ltr" /></label>
        </div>
        <SubmitButton className="btn btn-primary h-13">{fmt(t.payPage.pay, { amount: formatMAD(pay.amount, locale) })}</SubmitButton>
      </form>
      <form action={cancel}><button className="btn btn-ghost w-full">{t.payPage.cancel}</button></form>
    </div>
  );
}
