import { requireUser } from "@/lib/session";
import { getT, fmt } from "@/lib/i18n";
import { logout } from "@/app/actions";
import { LogOut } from "lucide-react";
import { SpaceNav } from "./SpaceNav";
import { PushToggle } from "@/components/PushToggle";

export default async function SpaceLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("CLIENT", "CARRIER");
  const { t } = await getT();
  const links =
    user.role === "CARRIER"
      ? [
          { href: "/espace/demandes", label: t.space.requests, icon: "inbox" },
          { href: "/espace/trajets", label: t.space.trips, icon: "route" },
          { href: "/espace/abonnement", label: t.space.subscription, icon: "badge" },
          { href: "/espace/portefeuille", label: t.space.wallet, icon: "wallet" },
          { href: "/espace/profil", label: t.space.profile, icon: "user" },
        ]
      : [
          { href: "/espace/envois", label: t.space.shipments, icon: "package" },
          { href: "/trajets", label: t.space.newShipment, icon: "search" },
          { href: "/espace/portefeuille", label: t.space.wallet, icon: "wallet" },
          { href: "/espace/profil", label: t.space.profile, icon: "user" },
        ];
  return (
    <div className="container-g grid gap-8 pb-28 pt-8 lg:grid-cols-[15rem_1fr] lg:pb-20">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="text-sm text-ink-soft">{fmt(t.space.hello, { name: user.name.split(" ")[0] })}</p>
        <SpaceNav links={links} />
        <form action={logout} className="mt-4 hidden lg:block">
          <button className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-ink-soft hover:bg-sand/60 hover:text-ink">
            <LogOut className="size-4" aria-hidden />
            {t.nav.logout}
          </button>
        </form>
      </aside>
      <div className="grid min-w-0 content-start gap-6">
        <PushToggle compact />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
