"use client";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export interface SidebarItem { key: string; label: string; icon: LucideIcon; href: string; badge?: number }

/** Left nav on desktop, horizontally scrolling tab bar on mobile. */
export function Sidebar({ items, active, title }: { items: SidebarItem[]; active: string; title?: string }) {
  return (
    <nav aria-label={title ?? "Section"} className="-mx-4 overflow-x-auto px-4 no-scrollbar lg:mx-0 lg:px-0">
      {title && <div className="mb-3 hidden px-3 text-xs font-semibold uppercase tracking-wider text-text-muted lg:block">{title}</div>}
      <ul className="flex gap-2 border-b border-border lg:flex-col lg:gap-1 lg:border-0">
        {items.map(({ key, label, icon: Icon, href, badge }) => (
          <li key={key}>
            <Link
              href={href}
              scroll={false}
              aria-current={active === key ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 whitespace-nowrap px-3 py-3 text-sm font-medium transition-colors lg:rounded-lg lg:py-2.5",
                active === key
                  ? "border-b-2 border-primary text-primary lg:border-0 lg:bg-primary-light"
                  : "text-text-secondary hover:text-primary lg:hover:bg-slate-50",
              )}
            >
              <Icon className="h-4 w-4" /> {label}
              {!!badge && <span className="ml-auto rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white">{badge}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
