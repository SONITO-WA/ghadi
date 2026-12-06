"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Inbox, Package, Route, Search, UserRound, Wallet } from "lucide-react";

const ICONS = { inbox: Inbox, route: Route, badge: BadgeCheck, wallet: Wallet, user: UserRound, package: Package, search: Search };

/** Navigation d'espace : colonne sur desktop, barre d'onglets fixe en bas sur mobile (style app native). */
export function SpaceNav({ links }: { links: { href: string; label: string; icon: string }[] }) {
  const path = usePathname();
  const isActive = (href: string) => path === href || (href !== "/trajets" && href !== "/admin" && path.startsWith(href + "/"));
  return (
    <>
      <nav className="mt-3 hidden lg:grid gap-1" aria-label="Espace">
        {links.map((l) => {
          const I = ICONS[l.icon as keyof typeof ICONS];
          const active = isActive(l.href);
          return (
            <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-bold transition-colors ${active ? "bg-night text-white" : "hover:bg-sand/60"}`}>
              <I className={`size-5 ${active ? "text-orange" : "text-royal"}`} aria-hidden />
              {l.label}
            </Link>
          );
        })}
      </nav>
      <nav className="liquid fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-40 rounded-[1.6rem] px-1 lg:hidden" aria-label="Espace">
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0,1fr))` }}>
          {links.map((l) => {
            const I = ICONS[l.icon as keyof typeof ICONS];
            const active = isActive(l.href);
            return (
              <li key={l.href}>
                <Link href={l.href} aria-current={active ? "page" : undefined} className={`mx-0.5 my-1 flex min-h-14 flex-col items-center justify-center gap-1 rounded-[1.2rem] px-1 text-[0.7rem] font-bold transition-colors ${active ? "bg-white/80 text-royal shadow-sm" : "text-ink-soft"}`}>
                  <I className={`size-5 ${active ? "text-orange" : ""}`} aria-hidden />
                  <span className="truncate max-w-full">{l.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
