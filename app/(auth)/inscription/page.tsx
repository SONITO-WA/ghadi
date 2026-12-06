import Link from "next/link";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n";
import { currentUser } from "@/lib/session";
import { AuthShell } from "../AuthShell";
import { GoogleButton, OrDivider } from "../GoogleButton";
import { SignupForm } from "../forms";

export const metadata = { title: "Créer un compte" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string; role?: string }> }) {
  const { next, role } = await searchParams;
  if (await currentUser()) redirect(next || "/espace");
  const { t } = await getT();
  return (
    <AuthShell title={t.auth.signupTitle} lead={t.auth.signupLead}>
      <GoogleButton next={next} />
      <OrDivider />
      <SignupForm next={next} defaultRole={role === "CARRIER" ? "CARRIER" : "CLIENT"} />
      <p className="mt-6 text-center text-ink-soft">
        {t.auth.haveAccount}{" "}
        <Link href={`/connexion${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-royal hover:underline">{t.nav.login}</Link>
      </p>
    </AuthShell>
  );
}
