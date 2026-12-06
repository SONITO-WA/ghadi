import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { getDb } from "@/lib/db/server";
import { one } from "@/lib/db";
import { CITIES } from "@/lib/cities";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/ui";
import { carrierDocsAction, profileAction } from "../actions";
import { PushToggle } from "@/components/PushToggle";
import { logout } from "@/app/actions";
import { LogOut, Repeat } from "lucide-react";

export const metadata = { title: "Profil" };

export default async function Profile() {
  const u = await requireUser();
  const { t, locale } = await getT();
  const cp = u.role === "CARRIER"
    ? one<{ company_name: string; cin_number: string | null; cin_document: string | null; vehicle: string | null; verification: string; bio: string | null; rib: string | null }>(getDb(), "SELECT * FROM carrier_profiles WHERE user_id = ?", u.id)
    : undefined;
  const vStyle: Record<string, string> = { VERIFIED: "bg-ok-50 text-ok", PENDING: "bg-warn-50 text-warn", REJECTED: "bg-bad-50 text-bad" };

  return (
    <div className="grid gap-8">
      <h1 className="text-3xl font-extrabold">{t.profile.title}</h1>
      <section aria-labelledby="acc" className="liquid flex flex-wrap items-center gap-4 rounded-[1.5rem] p-5">
        <span className="grid size-14 place-items-center rounded-2xl bg-night text-lg font-extrabold text-orange" aria-hidden>{u.name.split(" ").slice(0, 2).map((x) => x[0]).join("").toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <h2 id="acc" className="truncate text-lg font-extrabold">{u.name}</h2>
          <p className="truncate text-sm text-ink-soft" dir="ltr">{u.email}</p>
        </div>
        <form action={logout} className="flex flex-wrap gap-2">
          <button className="btn btn-ghost btn-sm" formAction={logout} name="switch" value="1"><Repeat className="size-4" aria-hidden />{t.profile.switchAccount}</button>
          <button className="btn btn-danger btn-sm"><LogOut className="size-4" aria-hidden />{t.nav.logout}</button>
        </form>
      </section>
      <PushToggle />
      <ActionForm action={profileAction} okText={t.profile.saved} className="grid gap-4 rounded-[1.5rem] border border-line bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field"><span className="label">{t.auth.name}</span><input name="name" required defaultValue={u.name} className="input" /></label>
          <label className="field"><span className="label">{t.auth.email}</span><input value={u.email} readOnly className="input bg-cream" dir="ltr" /></label>
          <label className="field">
            <span className="label">{t.auth.phone}</span>
            <input name="phone" type="tel" defaultValue={u.phone ?? ""} className="input num" dir="ltr" />
            <span className="flex items-center gap-2 text-sm">
              {u.phone_verified ? <span className="chip bg-ok-50 text-ok">{t.profile.phoneVerified}</span> : (
                <>
                  <span className="chip bg-warn-50 text-warn">{t.profile.phoneNotVerified}</span>
                  {u.phone && <Link href="/verification?next=/espace/profil" className="font-bold text-royal underline">{t.profile.verifyNow}</Link>}
                </>
              )}
            </span>
          </label>
          <label className="field"><span className="label">{t.auth.city}</span>
            <select name="city" defaultValue={u.city ?? ""} className="input">
              <option value="">—</option>
              {CITIES.map((c) => <option key={c.slug} value={c.slug}>{c[locale]}</option>)}
            </select>
          </label>
          <label className="field"><span className="label">{t.profile.language}</span>
            <select name="locale" defaultValue={u.locale} className="input"><option value="fr">Français</option><option value="ar">العربية</option></select>
          </label>
        </div>
        <SubmitButton className="btn btn-primary justify-self-start">{t.profile.save}</SubmitButton>
      </ActionForm>

      {cp && (
        <ActionForm action={carrierDocsAction} okText={t.carrier.docsSent} className="grid gap-4 rounded-[1.5rem] border border-line bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><BadgeCheck className="size-5 text-royal" aria-hidden />{t.carrier.verification}</h2>
            <span className={`chip ${vStyle[cp.verification]}`}>{t.carrier[cp.verification as "VERIFIED"]}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field"><span className="label">{t.auth.company}</span><input name="companyName" defaultValue={cp.company_name} className="input" /></label>
            <label className="field"><span className="label">{t.carrier.vehicle}</span><input name="vehicle" defaultValue={cp.vehicle ?? ""} className="input" /></label>
            <label className="field"><span className="label">{t.carrier.cin}</span><input name="cinNumber" defaultValue={cp.cin_number ?? ""} className="input num" dir="ltr" /></label>
            <label className="field"><span className="label">{t.carrier.cinDoc}</span><input name="cinDocument" type="file" accept="image/jpeg,image/png,image/webp" className="input" />{cp.cin_document && <a href={`/api/uploads/${cp.cin_document}`} target="_blank" className="text-sm font-bold text-royal underline">{t.admin.viewCin}</a>}</label>
          </div>
          <label className="field">
            <span className="label">{t.carrier.rib}</span>
            <input name="rib" defaultValue={cp.rib ?? ""} inputMode="numeric" placeholder="000 000 0000000000000000 00" className="input num" dir="ltr" />
            <span className="hint">{t.carrier.ribHint}</span>
          </label>
          <label className="field"><span className="label">{t.carrier.bio}</span><textarea name="bio" rows={3} defaultValue={cp.bio ?? ""} className="input" /></label>
          <SubmitButton className="btn btn-royal justify-self-start">{t.carrier.sendDocs}</SubmitButton>
        </ActionForm>
      )}
    </div>
  );
}
