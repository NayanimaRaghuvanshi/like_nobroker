"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Bell, Building2, CalendarCheck, ClipboardCheck, CreditCard, Flag, Globe, Users } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Dashboard", Icon: BarChart3 },
  { href: "/admin/listings", label: "Listings Moderation", Icon: ClipboardCheck },
  { href: "/admin/enquiries", label: "Enquiries & Visits", Icon: CalendarCheck },
  { href: "/admin/users", label: "User Management", Icon: Users },
  { href: "/admin/localities", label: "Localities", Icon: Building2 },
  { href: "/admin/subscriptions", label: "Subscriptions & Revenue", Icon: CreditCard },
  { href: "/admin/reports", label: "Reports", Icon: Flag },
  { href: "/admin/notifications", label: "Notifications", Icon: Bell },
  { href: "/admin/seo", label: "SEO Pages", Icon: Globe },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <aside className="border-b border-border bg-slate-900 text-white xl:sticky xl:top-0 xl:h-screen xl:border-b-0">
      <div className="flex items-center justify-between p-4 xl:block xl:p-5">
        <Logo dark compact />
        <div className="text-xs text-slate-400 xl:mt-1">Admin Panel</div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-2 pb-2 no-scrollbar xl:flex-col xl:px-3">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = href === "/admin" ? path === href : path.startsWith(href);
          return (
            <Link key={href} href={href} className={cn("flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm", active ? "bg-primary text-white" : "text-slate-300 hover:bg-white/10")}>
              <Icon className="h-4 w-4" /> {label}
            </Link>
          );
        })}
        <Link href="/" className="mt-4 hidden px-3 text-xs text-slate-400 hover:text-white xl:block">← Back to site</Link>
      </nav>
    </aside>
  );
}
