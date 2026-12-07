import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M4 15 16 4l12 11" fill="none" stroke="#6366F1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 13v14h18V13" fill="none" stroke="#6366F1" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="15" cy="19" r="4" fill="none" stroke="#F59E0B" strokeWidth="2.5" />
      <path d="m18 22 3 3" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ compact, dark, className }: { compact?: boolean; dark?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-heading font-bold", className)} aria-label="FlatFinder home">
      <LogoIcon className={cn("transition-all", compact ? "h-7 w-7" : "h-8 w-8")} />
      <span className={cn("transition-all", compact ? "text-lg" : "text-xl", dark ? "text-white" : "text-[#1E293B]")}>FlatFinder</span>
    </Link>
  );
}
