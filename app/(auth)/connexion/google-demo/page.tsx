import { notFound, redirect } from "next/navigation";
import { getT } from "@/lib/i18n";
import { getDb } from "@/lib/db/server";
import { upsertGoogleUser } from "@/lib/services/auth";
import { startSession } from "@/lib/session";
import { AuthShell } from "../../AuthShell";

/** Simulation du retour Google quand OAuth n'est pas configuré (développement uniquement). */
export default async function GoogleDemo({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { next } = await searchParams;
  const { t } = await getT();
  async function go(f: FormData) {
    "use server";
    const email = String(f.get("email") ?? "").trim();
    const name = String(f.get("name") ?? "").trim();
    const u = upsertGoogleUser(getDb(), { sub: `demo-${email}`, email, name });
    await startSession(u.id);
    const n = String(f.get("next") ?? "");
    redirect(n.startsWith("/") && !n.startsWith("//") ? n : u.role === "ADMIN" ? "/admin" : "/espace");
  }
  return (
    <AuthShell title={t.auth.googleDemoTitle} lead={t.auth.googleDemoLead}>
      <p className="mb-6 rounded-xl bg-royal-50 p-4 text-sm text-royal">
        Pour activer le vrai Google : créez un identifiant OAuth dans Google Cloud, collez <code>GOOGLE_CLIENT_ID</code> et <code>GOOGLE_CLIENT_SECRET</code> dans <code>.env.local</code>, puis relancez le serveur. Guide pas à pas : <code>docs/GOOGLE_OAUTH.md</code>.
      </p>
      <form action={go} className="grid gap-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <div className="field">
          <label htmlFor="name" className="label">{t.auth.name}</label>
          <input id="name" name="name" required defaultValue="Yasmine Idrissi" className="input" />
        </div>
        <div className="field">
          <label htmlFor="email" className="label">{t.auth.email}</label>
          <input id="email" name="email" type="email" required defaultValue="yasmine.demo@gmail.com" className="input" dir="ltr" />
        </div>
        <button className="btn btn-primary h-13">{t.auth.googleDemoSubmit}</button>
      </form>
    </AuthShell>
  );
}
