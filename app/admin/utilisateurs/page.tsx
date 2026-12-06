import { getT, fmt } from "@/lib/i18n";
import { formatDate } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { listUsers } from "@/lib/services/admin";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/ui";
import { userStatusAction, verifyCarrierAction } from "../actions";

export const metadata = { title: "Utilisateurs" };

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const { q, role } = await searchParams;
  const { t, locale } = await getT();
  const users = listUsers(getDb(), q, role);
  const vStyle: Record<string, string> = { VERIFIED: "bg-ok-50 text-ok", PENDING: "bg-warn-50 text-warn", REJECTED: "bg-bad-50 text-bad" };
  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-extrabold">{t.admin.users}</h1>
      <form className="flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder={t.admin.search} aria-label={t.admin.search} className="input max-w-sm flex-1" />
        <select name="role" defaultValue={role ?? ""} className="input w-auto" aria-label={t.admin.role}>
          <option value="">{t.admin.all}</option>
          <option value="CLIENT">{t.admin.CLIENT}</option>
          <option value="CARRIER">{t.admin.CARRIER}</option>
          <option value="ADMIN">{t.admin.ADMIN}</option>
        </select>
        <button className="btn btn-royal">{t.hero.cta.split(" ")[0]}</button>
      </form>
      <ul className="grid gap-3">
        {users.map((u) => (
          <li key={u.id} className="grid gap-3 rounded-[1.25rem] border border-line bg-white p-4 md:grid-cols-[1fr_auto] md:items-center">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-extrabold">
                {u.company_name ?? u.name}
                <span className="chip bg-cream">{t.admin[u.role as "CLIENT"]}</span>
                <span className={`chip ${u.status === "ACTIVE" ? "bg-ok-50 text-ok" : "bg-bad-50 text-bad"}`}>{t.admin[u.status as "ACTIVE"]}</span>
                {u.verification && <span className={`chip ${vStyle[u.verification]}`}>{t.carrier[u.verification as "VERIFIED"]}</span>}
              </p>
              <p className="truncate text-sm text-ink-soft" dir="auto">{u.company_name ? `${u.name} — ` : ""}{u.email} {u.phone && `· ${u.phone}`}</p>
              {u.role === "CARRIER" && (
                <p className="text-sm text-ink-soft">
                  {u.vehicle} {u.cin_number && `· CIN ${u.cin_number}`} · {u.sub_until ? fmt(t.admin.subUntil, { date: formatDate(u.sub_until, locale) }) : t.admin.noSub}
                  {u.cin_document && <> · <a href={`/api/uploads/${u.cin_document}`} target="_blank" className="font-bold text-royal underline">{t.admin.viewCin}</a></>}
                </p>
              )}
            </div>
            {u.role !== "ADMIN" && (
              <div className="flex flex-wrap gap-2">
                {u.role === "CARRIER" && u.verification !== "VERIFIED" && (
                  <ActionForm action={verifyCarrierAction}>
                    <input type="hidden" name="id" value={u.id} /><input type="hidden" name="v" value="VERIFIED" />
                    <SubmitButton className="btn btn-royal btn-sm">{t.admin.verify}</SubmitButton>
                  </ActionForm>
                )}
                {u.role === "CARRIER" && u.verification === "PENDING" && (
                  <ActionForm action={verifyCarrierAction}>
                    <input type="hidden" name="id" value={u.id} /><input type="hidden" name="v" value="REJECTED" />
                    <SubmitButton className="btn btn-ghost btn-sm">{t.admin.reject}</SubmitButton>
                  </ActionForm>
                )}
                <ActionForm action={userStatusAction}>
                  <input type="hidden" name="id" value={u.id} />
                  <input type="hidden" name="status" value={u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} />
                  <SubmitButton className={`btn btn-sm ${u.status === "ACTIVE" ? "btn-danger" : "btn-primary"}`}>{u.status === "ACTIVE" ? t.admin.suspend : t.admin.activate}</SubmitButton>
                </ActionForm>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
