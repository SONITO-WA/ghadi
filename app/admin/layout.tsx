import { requireUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { SpaceNav } from "../espace/SpaceNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireUser("ADMIN");
  const { t } = await getT();
  const links = [
    { href: "/admin", label: t.admin.dashboard, icon: "route" },
    { href: "/admin/utilisateurs", label: t.admin.users, icon: "user" },
    { href: "/admin/trajets", label: t.admin.trips, icon: "package" },
    { href: "/admin/finances", label: t.admin.finance, icon: "wallet" },
  ];
  return (
    <div className="container-g grid gap-8 pb-28 pt-8 lg:grid-cols-[15rem_1fr] lg:pb-20">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="text-sm font-bold text-ink-soft">{t.admin.title}</p>
        <SpaceNav links={links} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
