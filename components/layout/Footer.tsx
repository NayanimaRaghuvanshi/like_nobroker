import Link from "next/link";
import { LogoIcon } from "@/components/shared/Logo";
import { SocialIcon } from "@/components/shared/Social";
import { CITIES } from "@/lib/data/geo";

const COLS = [
  { title: "For Tenants", links: [["Search Flats", "/flats-for-rent"], ["PG/Hostel", "/pg-hostel/bangalore"], ["Flatmates", "/flatmates/bangalore"], ["Locality Guide", "/locality/bangalore/koramangala"], ["Rent Calculator", "/blog/rent-affordability-calculator"]] },
  { title: "For Owners", links: [["Post Property", "/post-property"], ["Owner Dashboard", "/dashboard/owner"], ["Pricing Plans", "/pricing/owners"], ["Owner FAQs", "/pricing/owners#faq"]] },
  { title: "Company", links: [["About", "/about"], ["Blog", "/blog"], ["Careers", "/about#careers"], ["Contact", "/contact"], ["Help Center", "/contact#help"]] },
];

export function Footer() {
  return (
    <footer className="bg-slate-900 pb-24 pt-16 text-white lg:pb-10">
      <div className="container-ff">
        <div className="grid gap-10 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2 font-heading text-xl font-bold">
              <LogoIcon className="h-8 w-8" /> FlatFinder
            </Link>
            <p className="mt-3 max-w-xs text-sm text-slate-400">Find Your Perfect Rental Home — Zero Brokerage. Verified owners, real photos, direct contact.</p>
            <div className="mt-5 flex gap-2">
              {["WhatsApp", "Instagram", "Twitter", "YouTube", "LinkedIn"].map((s) => (
                <a key={s} href="#" aria-label={s} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-primary">
                  <SocialIcon name={s} className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          {COLS.map((c) => (
            <div key={c.title}>
              <h4 className="mb-4 font-heading text-base font-semibold text-white lg:text-base">{c.title}</h4>
              <ul className="space-y-2.5 text-sm text-slate-400">
                {c.links.map(([label, href]) => (
                  <li key={label}><Link href={href} className="hover:text-white">{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="my-8 h-px bg-white/10" />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="font-semibold text-slate-300">Top Cities:</span>
          {CITIES.map((c) => (
            <Link key={c.slug} href={`/flats-for-rent/${c.slug}`} className="text-slate-400 hover:text-white">{c.name}</Link>
          ))}
        </div>
        <div className="mt-6 flex flex-col gap-2 text-xs text-slate-500 md:flex-row md:items-center md:justify-between">
          <span>© 2026 FlatFinder. All rights reserved.</span>
          <span className="flex gap-4"><Link href="/terms" className="hover:text-white">Terms</Link><Link href="/privacy" className="hover:text-white">Privacy</Link></span>
        </div>
      </div>
    </footer>
  );
}
