"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, Heart, LayoutDashboard, LogOut, Menu, Settings, X } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { useAuthStore } from "@/store/useAuthStore";
import { useSearchStore } from "@/store/useSearchStore";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const city = useSearchStore((s) => s.city);
  const { user, openAuth, logout } = useAuthStore();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const links = [
    { href: "/flats-for-rent", label: "Rent", match: "/flats-for-rent" },
    { href: `/pg-hostel/${city}`, label: "PG/Hostel", match: "/pg-hostel" },
    { href: `/flatmates/${city}`, label: "Flatmates", match: "/flatmates" },
    { href: "/blog", label: "Blog", match: "/blog" },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const close = (e: MouseEvent) => menuRef.current && !menuRef.current.contains(e.target as Node) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  useEffect(() => { setDrawer(false); setMenu(false); }, [pathname]);

  const isOwner = user && ["owner", "both"].includes(user.role);
  const dashboard = user?.role === "admin" ? "/admin" : isOwner ? "/dashboard/owner" : "/dashboard/seeker";
  const initials = (user?.name ?? "U").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      <header className={cn("sticky top-0 z-50 border-b border-border bg-surface/95 backdrop-blur-sm transition-all", scrolled ? "h-14 shadow-sm" : "h-14 lg:h-16")}>
        <div className="container-ff flex h-full items-center justify-between gap-4">
          <button className="-ml-2 p-2 lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}>
            <Menu className="h-6 w-6" />
          </button>
          <Logo compact={scrolled} />
          <nav className="ml-8 hidden flex-1 items-center gap-1 lg:flex" aria-label="Main">
            {links.map((l) => {
              const active = pathname.startsWith(l.match);
              return (
                <Link key={l.label} href={l.href} className={cn("relative px-3 py-2 text-[15px] font-medium transition-colors hover:text-primary", active ? "font-semibold text-primary after:absolute after:inset-x-3 after:-bottom-[1px] after:h-0.5 after:rounded-full after:bg-primary" : "text-text-secondary")}>
                  {l.label}
                </Link>
              );
            })}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            <Link href="/post-property" className="btn-ghost">Post Property <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Free</span></Link>
            {user ? (
              <div className="relative" ref={menuRef}>
                <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full border border-border py-1 pl-1 pr-3 hover:border-primary" aria-expanded={menu} aria-haspopup="menu">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">{initials}</span>
                  <span className="max-w-[120px] truncate text-sm font-medium">{user.name ?? "Account"}</span>
                  <ChevronDown className="h-4 w-4 text-text-secondary" />
                </button>
                {menu && (
                  <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-lg animate-slide-down">
                    <MenuItem href={dashboard} icon={LayoutDashboard}>Dashboard</MenuItem>
                    {isOwner && <MenuItem href="/dashboard/owner" icon={LayoutDashboard}>My Listings</MenuItem>}
                    <MenuItem href="/dashboard/seeker?tab=shortlisted" icon={Heart}>Shortlist</MenuItem>
                    <MenuItem href="/dashboard/seeker?tab=preferences" icon={Settings}>Settings</MenuItem>
                    <button role="menuitem" onClick={async () => { await logout(); router.refresh(); }} className="flex w-full items-center gap-2 border-t border-border px-4 py-2.5 text-sm text-error hover:bg-error-light">
                      <LogOut className="h-4 w-4" /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={() => openAuth()} className="btn-primary px-5 py-2">Login / Signup</button>
            )}
          </div>
          <Link href={user ? "/dashboard/seeker?tab=alerts" : "#"} onClick={(e) => { if (!user) { e.preventDefault(); openAuth(); } }} className="-mr-2 p-2 lg:hidden" aria-label="Notifications">
            <Bell className="h-6 w-6" />
          </Link>
        </div>
      </header>

      {drawer && (
        <div className="fixed inset-0 z-[60] bg-black/40 lg:hidden animate-fade-in" onClick={() => setDrawer(false)}>
          <aside className="h-full w-72 bg-surface p-5 shadow-xl" onClick={(e) => e.stopPropagation()} aria-label="Menu">
            <div className="mb-6 flex items-center justify-between">
              <Logo compact />
              <button onClick={() => setDrawer(false)} aria-label="Close menu" className="p-1"><X className="h-6 w-6" /></button>
            </div>
            {user ? (
              <div className="mb-4 rounded-xl bg-primary-light p-3 text-sm">
                <div className="font-semibold">{user.name ?? "Welcome"}</div>
                <div className="text-text-secondary">+91 {user.phone}</div>
              </div>
            ) : (
              <button onClick={() => { setDrawer(false); openAuth(); }} className="btn-primary mb-4 w-full">Login / Signup</button>
            )}
            <nav className="flex flex-col text-[15px]">
              {[...links, { href: "/post-property", label: "Post Property — Free" }, { href: dashboard, label: "Dashboard" },
                { href: "/pricing/owners", label: "Owner Plans" }, { href: "/pricing/seekers", label: "Seeker Plans" },
                { href: "/locality/bangalore/koramangala", label: "Locality Guides" }].map((l) => (
                <Link key={l.label} href={l.href} className="rounded-lg px-3 py-3 font-medium hover:bg-primary-light hover:text-primary">{l.label}</Link>
              ))}
              {user && (
                <button onClick={async () => { await logout(); setDrawer(false); router.refresh(); }} className="mt-2 rounded-lg px-3 py-3 text-left font-medium text-error hover:bg-error-light">Logout</button>
              )}
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}

function MenuItem({ href, icon: Icon, children }: { href: string; icon: typeof Heart; children: React.ReactNode }) {
  return (
    <Link role="menuitem" href={href} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-primary-light hover:text-primary">
      <Icon className="h-4 w-4" /> {children}
    </Link>
  );
}
