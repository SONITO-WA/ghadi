import Link from "next/link";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n";
import { currentUser } from "@/lib/session";
import { getDb, hasDemoData } from "@/lib/db/server";
import { AuthShell } from "../AuthShell";
import { GoogleButton, OrDivider } from "../GoogleButton";
import { LoginForm } from "../forms";

export const metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  if (await currentUser()) redirect(next || "/espace");
  const { t } = await getT();
  return (
    <AuthShell title={t.auth.loginTitle} lead={t.auth.loginLead}>
      {error && <p role="alert" className="mb-4 rounded-xl bg-bad-50 px-4 py-3 text-sm font-semibold text-bad">{(t.errors as Record<string, string>)[error] ?? t.errors.UNKNOWN}</p>}
      <GoogleButton next={next} />
      <OrDivider />
      <LoginForm next={next} />
      <p className="mt-6 text-center text-ink-soft">
        {t.auth.noAccount}{" "}
        <Link href={`/inscription${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-royal hover:underline">{t.nav.signup}</Link>
      </p>
      {process.env.NODE_ENV !== "production" && hasDemoData(getDb()) && (
        <details className="mt-8 rounded-2xl border border-dashed border-sand-300 p-4 text-sm">
          <summary className="font-bold">{t.auth.demoAccounts}</summary>
          <ul className="mt-2 grid gap-1 num" dir="ltr">
            <li>salma@ghadi.ma — expéditrice</li>
            <li>atlas@ghadi.ma — transporteur</li>
            <li>admin@ghadi.ma — administrateur</li>
            <li className="text-ink-soft">mot de passe : ghadi2026</li>
          </ul>
        </details>
      )}
    </AuthShell>
  );
}
