import Link from "next/link";
import { getT } from "@/lib/i18n";
import { currentUser } from "@/lib/session";
import { getDb } from "@/lib/db/server";
import { all, one } from "@/lib/db";
import { Logo } from "./Logo";
import { HeaderClient } from "./HeaderClient";

export async function Header() {
  const { t } = await getT();
  const user = await currentUser();
  const notifications = user
    ? all<{ id: string; title: string; body: string; link: string | null; read: number; created_at: string }>(
        getDb(),
        "SELECT id, title, body, link, read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 12",
        user.id,
      )
    : [];
  const company = user?.role === "CARRIER" ? one<{ company_name: string }>(getDb(), "SELECT company_name FROM carrier_profiles WHERE user_id = ?", user.id)?.company_name : undefined;

  return (
    <header className="sticky top-0 z-40 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4">
      <div className="liquid mx-auto flex h-16 max-w-[78rem] items-center gap-3 rounded-full ps-4 pe-2 sm:ps-6">
        <Logo />
        <nav className="ms-4 hidden items-center gap-0.5 whitespace-nowrap text-[0.95rem] font-semibold xl:flex" aria-label="Navigation principale">
          <Link href="/trajets" className="rounded-full px-3.5 py-2 hover:bg-white/70">{t.nav.search}</Link>
          <Link href="/carte" className="rounded-full px-3.5 py-2 hover:bg-white/70">{t.picker.nav}</Link>
          <Link href={user?.role === "CARRIER" ? "/espace/trajets" : "/inscription?role=CARRIER"} className="rounded-full px-3.5 py-2 hover:bg-white/70">{t.nav.publish}</Link>
          <Link href="/#comment" className="rounded-full px-3.5 py-2 hover:bg-white/70">{t.nav.how}</Link>
        </nav>
        <HeaderClient
          user={user ? { name: user.name, email: user.email, role: user.role, company } : null}
          notifications={notifications}
        />
      </div>
    </header>
  );
}
