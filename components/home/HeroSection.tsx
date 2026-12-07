import Link from "next/link";
import { SearchBar } from "@/components/search/SearchBar";
import { StatCounter } from "@/components/shared/StatCounter";
import { SmartImage } from "@/components/shared/SmartImage";
import { HERO_IMAGE } from "@/lib/data/geo";

const CHIPS: [string, string][] = [
  ["1 RK", "bhk=1RK"], ["1 BHK", "bhk=1BHK"], ["2 BHK", "bhk=2BHK"], ["3 BHK", "bhk=3BHK"],
  ["< ₹10K", "maxRent=10000"], ["< ₹15K", "maxRent=15000"], ["< ₹20K", "maxRent=20000"],
  ["Furnished", "furnishing=furnished"], ["Semi-Furnished", "furnishing=semi_furnished"],
];

export function HeroSection() {
  return (
    <>
      <section className="relative flex min-h-[560px] items-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800 lg:min-h-[640px]">
        <SmartImage src={HERO_IMAGE} alt="" eager fallback="none" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-black/40" />
        <div className="container-ff relative w-full py-12 text-center">
          <h1 className="text-3xl font-bold text-white lg:text-5xl lg:leading-tight">Find Your Perfect Rental Home</h1>
          <p className="mt-3 text-lg text-white/80">Zero Brokerage • Verified Owners • Instant Connect</p>
          <div className="mt-8 text-left"><SearchBar variant="hero" /></div>
          <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar md:flex-wrap md:justify-center">
            {CHIPS.map(([label, q]) => (
              <Link key={label} href={`/flats-for-rent?${q}`} className="shrink-0 rounded-full border border-white/30 bg-white/20 px-4 py-2 text-sm text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-primary">
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="bg-primary py-6 text-white" aria-label="FlatFinder in numbers">
        <div className="container-ff grid grid-cols-2 gap-6 text-center xl:grid-cols-4">
          <Stat icon="✅" value={<><StatCounter value={50000} suffix="+" /></>} label="Verified Listings" />
          <Stat icon="🏠" value={<StatCounter value={100000} suffix="+" />} label="Happy Tenants" />
          <Stat icon="🚫" value="Zero" label="Brokerage" />
          <Stat icon="⚡" value="Direct" label="Owner Contact" />
        </div>
      </section>
    </>
  );
}

function Stat({ icon, value, label }: { icon: string; value: React.ReactNode; label: string }) {
  return (
    <div>
      <div className="text-2xl" aria-hidden>{icon}</div>
      <div className="mt-1 font-heading text-xl font-bold lg:text-2xl">{value}</div>
      <div className="text-sm text-white/80">{label}</div>
    </div>
  );
}
