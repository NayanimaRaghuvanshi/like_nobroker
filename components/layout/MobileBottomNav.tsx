"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, PlusCircle, Search, User } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { cn } from "@/lib/utils";

/** Hidden on property pages, which show their own sticky contact bar. */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, openAuth } = useAuthStore();
  if (pathname.startsWith("/property/") || pathname.startsWith("/admin") || pathname.startsWith("/post-property")) return null;
  const me = user ? (["owner", "both"].includes(user.role) ? "/dashboard/owner" : "/dashboard/seeker") : null;
  const tabs = [
    { href: "/flats-for-rent", label: "Search", Icon: Search, active: pathname === "/" || pathname.startsWith("/flats-for-rent") },
    { href: "/dashboard/seeker?tab=shortlisted", label: "Saved", Icon: Heart, active: pathname.startsWith("/dashboard/seeker"), auth: true },
    { href: "/post-property", label: "Post", Icon: PlusCircle, active: false, accent: true },
    { href: me ?? "#", label: "Me", Icon: User, active: pathname.startsWith("/dashboard/owner"), auth: true },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-4 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Bottom navigation">
      {tabs.map(({ href, label, Icon, active, accent, auth }) => (
        <Link
          key={label}
          href={href}
          onClick={(e) => {
            if (auth && !user) { e.preventDefault(); openAuth(() => { window.location.href = href === "#" ? "/dashboard/seeker" : href; }); }
          }}
          className={cn("flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium", active ? "text-primary" : "text-text-muted")}
        >
          <Icon className={cn("h-6 w-6", accent && "text-accent")} aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}
