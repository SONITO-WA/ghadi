"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, ChevronDown, Download, Languages, LayoutDashboard, LogIn, LogOut, Menu, Package, Route, UserPlus, UserRound, Wallet, X } from "lucide-react";
import { useT } from "./I18nProvider";
import { logout, markNotificationsRead, setLocale } from "@/app/actions";
import { useInstallPrompt } from "./PwaRegister";

type Notif = { id: string; title: string; body: string; link: string | null; read: number; created_at: string };
type U = { name: string; email: string; role: string; company?: string };

export function LangSwitch({ className = "" }: { className?: string }) {
  const { locale } = useT();
  const [pending, start] = useTransition();
  const next = locale === "fr" ? "ar" : "fr";
  return (
    <button
      type="button"
      onClick={() => start(() => setLocale(next))}
      disabled={pending}
      className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold hover:bg-white/70 ${className}`}
      aria-label={next === "ar" ? "التبديل إلى العربية" : "Passer en français"}
    >
      <Languages className="size-4" aria-hidden />
      <span lang={next}>{next === "ar" ? "العربية" : "Français"}</span>
    </button>
  );
}

const initials = (n: string) => n.split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

export function HeaderClient({ user, notifications: initial }: { user: U | null; notifications: Notif[] }) {
  const { t } = useT();
  const router = useRouter();
  const [open, setOpen] = useState<"menu" | "bell" | "account" | null>(null);
  const [notifications, setNotifications] = useState(initial);
  const [toast, setToast] = useState<Notif | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const install = useInstallPrompt();
  const unread = notifications.filter((n) => !n.read).length;
  const spaceHref = user?.role === "ADMIN" ? "/admin" : "/espace";

  useEffect(() => setNotifications(initial), [initial]);

  // Fermeture au clic extérieur / Échap
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const onClick = (e: MouseEvent) => {
      if (open && open !== "menu" && root.current && !root.current.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => (window.removeEventListener("keydown", onKey), window.removeEventListener("mousedown", onClick));
  }, [open]);

  // Notifications en (quasi) temps réel : interrogation légère toutes les 10 s quand l'onglet est visible.
  const poll = useCallback(async () => {
    if (!user || document.visibilityState !== "visible") return;
    try {
      const r = await fetch("/api/notifications", { cache: "no-store" });
      if (!r.ok) return;
      const list = (await r.json()) as Notif[];
      setNotifications((prev) => {
        const known = new Set(prev.map((n) => n.id));
        const fresh = list.filter((n) => !known.has(n.id) && !n.read);
        if (fresh.length) {
          setToast(fresh[0]);
          router.refresh(); // met à jour statuts, soldes et listes de la page courante
        }
        return list;
      });
      if ("setAppBadge" in navigator) {
        const n = list.filter((x) => !x.read).length;
        (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
      }
    } catch {}
  }, [user, router]);

  useEffect(() => {
    if (!user) return;
    const id = setInterval(poll, 10000);
    const onVis = () => document.visibilityState === "visible" && poll();
    document.addEventListener("visibilitychange", onVis);
    return () => (clearInterval(id), document.removeEventListener("visibilitychange", onVis));
  }, [user, poll]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(id);
  }, [toast]);

  const toggleBell = () => {
    const next = open === "bell" ? null : "bell";
    setOpen(next);
    if (next && unread) {
      markNotificationsRead();
      setNotifications((l) => l.map((n) => ({ ...n, read: 1 })));
    }
  };

  const accountLinks = user
    ? user.role === "ADMIN"
      ? [{ href: "/admin", label: t.nav.admin, Icon: LayoutDashboard }]
      : user.role === "CARRIER"
        ? [
            { href: "/espace/demandes", label: t.space.requests, Icon: Package },
            { href: "/espace/trajets", label: t.space.trips, Icon: Route },
            { href: "/espace/portefeuille", label: t.space.wallet, Icon: Wallet },
            { href: "/espace/profil", label: t.space.profile, Icon: UserRound },
          ]
        : [
            { href: "/espace/envois", label: t.space.shipments, Icon: Package },
            { href: "/espace/portefeuille", label: t.space.wallet, Icon: Wallet },
            { href: "/espace/profil", label: t.space.profile, Icon: UserRound },
          ]
    : [];

  const pop = { initial: { opacity: 0, y: -6, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -4 }, transition: { duration: 0.16 } };

  return (
    <div ref={root} className="ms-auto flex items-center gap-1">
      {install.canInstall && (
        <button type="button" onClick={install.prompt} className="hidden h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold hover:bg-white/70 lg:inline-flex">
          <Download className="size-4" aria-hidden />
          {t.nav.install}
        </button>
      )}
      <span className="hidden sm:inline-flex"><LangSwitch /></span>

      {user && (
        <div className="relative">
          <button type="button" onClick={toggleBell} className="relative grid size-10 place-items-center rounded-full hover:bg-white/70" aria-label={`${t.nav.notifications}${unread ? ` (${unread})` : ""}`} aria-expanded={open === "bell"}>
            <Bell className="size-5" aria-hidden />
            {unread > 0 && <span className="absolute end-1.5 top-1.5 grid h-[1.1rem] min-w-[1.1rem] place-items-center rounded-full bg-orange px-1 text-[0.68rem] font-extrabold text-night num">{unread}</span>}
          </button>
          <AnimatePresence>
            {open === "bell" && (
              <motion.div {...pop} className="liquid liquid-solid absolute end-0 mt-3 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.5rem]">
                <p className="px-4 pb-2 pt-3 font-bold">{t.nav.notifications}</p>
                <ul className="max-h-96 overflow-auto">
                  {notifications.length === 0 && <li className="px-4 pb-4 text-sm text-ink-soft">{t.nav.noNotifications}</li>}
                  {notifications.map((n) => (
                    <li key={n.id} className="border-t border-white/60">
                      <Link href={n.link ?? spaceHref} onClick={() => setOpen(null)} className="block px-4 py-3 hover:bg-white/60">
                        <span className="flex items-center gap-2 text-sm font-bold">
                          {!n.read && <span className="size-2 rounded-full bg-orange" aria-hidden />}
                          {n.title}
                        </span>
                        <span className="block text-sm text-ink-soft">{n.body}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Compte : connecté → menu avec déconnexion ; sinon connexion / inscription */}
      {user ? (
        <div className="relative">
          <button type="button" onClick={() => setOpen(open === "account" ? null : "account")} aria-label={`${t.nav.space} : ${user.name}`} aria-expanded={open === "account"} aria-haspopup="menu" className="flex h-11 items-center gap-2 rounded-full bg-night ps-1 pe-3 text-white hover:bg-night-800">
            <span className="grid size-9 place-items-center rounded-full bg-orange text-sm font-extrabold text-night" aria-hidden>{initials(user.name)}</span>
            <span className="hidden max-w-[9rem] truncate text-sm font-bold sm:block">{user.name.split(" ")[0]}</span>
            <ChevronDown className="size-4 opacity-70" aria-hidden />
          </button>
          <AnimatePresence>
            {open === "account" && (
              <motion.div {...pop} role="menu" className="liquid liquid-solid absolute end-0 mt-3 w-[min(18rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.5rem] p-2">
                <div className="rounded-[1.1rem] bg-white/70 p-3">
                  <p className="truncate font-extrabold">{user.company ?? user.name}</p>
                  <p className="truncate text-sm text-ink-soft" dir="ltr">{user.email}</p>
                  <span className="chip mt-2 bg-royal-50 text-royal">{t.admin[user.role as "CLIENT"]}</span>
                </div>
                <ul className="mt-1 grid">
                  {accountLinks.map(({ href, label, Icon }) => (
                    <li key={href}>
                      <Link role="menuitem" href={href} onClick={() => setOpen(null)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold hover:bg-white/70">
                        <Icon className="size-4 text-royal" aria-hidden />
                        {label}
                      </Link>
                    </li>
                  ))}
                  <li className="sm:hidden"><LangSwitch className="w-full justify-start rounded-xl" /></li>
                </ul>
                <form action={logout} className="mt-1 border-t border-white/70 pt-1">
                  <button role="menuitem" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 font-bold text-bad hover:bg-bad-50">
                    <LogOut className="size-4" aria-hidden />
                    {t.nav.logout}
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <Link href="/connexion" className="btn btn-sm hidden hover:bg-white/70 sm:inline-flex"><LogIn className="size-4" aria-hidden />{t.nav.login}</Link>
          <Link href="/inscription" className="btn btn-primary btn-sm hidden sm:inline-flex"><UserPlus className="size-4" aria-hidden />{t.nav.signup}</Link>
          <Link href="/connexion" className="btn btn-primary btn-sm sm:hidden"><LogIn className="size-4" aria-hidden />{t.nav.login}</Link>
        </div>
      )}

      <button type="button" className="grid size-11 place-items-center rounded-full hover:bg-white/70 xl:hidden" onClick={() => setOpen(open === "menu" ? null : "menu")} aria-label={t.nav.menu} aria-expanded={open === "menu"}>
        {open === "menu" ? <X className="size-6" /> : <Menu className="size-6" />}
      </button>

      <AnimatePresence>
        {open === "menu" && (
          <motion.nav {...pop} className="liquid liquid-solid fixed inset-x-2 top-[4.75rem] z-40 rounded-[1.75rem] p-3 xl:hidden" aria-label={t.nav.menu}>
            <ul className="grid gap-1 text-lg font-bold" onClick={() => setOpen(null)}>
              <li><Link className="block rounded-2xl px-4 py-3 hover:bg-white/70" href="/trajets">{t.nav.search}</Link></li>
              <li><Link className="block rounded-2xl px-4 py-3 hover:bg-white/70" href="/carte">{t.picker.nav}</Link></li>
              <li><Link className="block rounded-2xl px-4 py-3 hover:bg-white/70" href={user?.role === "CARRIER" ? "/espace/trajets" : "/inscription?role=CARRIER"}>{t.nav.publish}</Link></li>
              <li><Link className="block rounded-2xl px-4 py-3 hover:bg-white/70" href="/#comment">{t.nav.how}</Link></li>
              {!user && <li><Link className="block rounded-2xl px-4 py-3 hover:bg-white/70" href="/connexion">{t.nav.login}</Link></li>}
            </ul>
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-white/70 pt-3">
              <LangSwitch />
              {install.canInstall && (
                <button type="button" onClick={install.prompt} className="btn btn-ghost btn-sm"><Download className="size-4" />{t.nav.install}</button>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Toast de notification en direct */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            className="liquid-dark fixed bottom-24 start-1/2 z-50 w-[min(24rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-[1.4rem] p-4 rtl:translate-x-1/2 lg:bottom-6"
          >
            <Link href={toast.link ?? spaceHref} onClick={() => setToast(null)} className="flex gap-3">
              <Bell className="mt-0.5 size-5 shrink-0 text-orange" aria-hidden />
              <span>
                <span className="block font-bold">{toast.title}</span>
                <span className="block text-sm text-white/80">{toast.body}</span>
              </span>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
