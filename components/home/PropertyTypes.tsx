import Link from "next/link";

export function PropertyTypes({ counts }: { counts: Record<string, number> }) {
  const types = [
    { icon: "🛋️", label: "1 RK", href: "/flats-for-rent?bhk=1RK", key: "1RK" },
    { icon: "🏠", label: "1 BHK", href: "/flats-for-rent?bhk=1BHK", key: "1BHK" },
    { icon: "🏡", label: "2 BHK", href: "/flats-for-rent?bhk=2BHK", key: "2BHK" },
    { icon: "🏘️", label: "3 BHK", href: "/flats-for-rent?bhk=3BHK", key: "3BHK" },
    { icon: "🏰", label: "4+ BHK", href: "/flats-for-rent?bhk=4BHK,4%2BBHK", key: "4+" },
    { icon: "🏚️", label: "Independent House", href: "/flats-for-rent?type=independent_house,villa", key: "house" },
    { icon: "🛏️", label: "PG/Hostel", href: "/pg-hostel/bangalore", key: "pg" },
    { icon: "👥", label: "Flatmate", href: "/flatmates/bangalore", key: "flatmate" },
  ];
  return (
    <section className="bg-surface py-16" aria-labelledby="types-h">
      <div className="container-ff">
        <h2 id="types-h">Browse by Property Type</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {types.map((t) => (
            <Link key={t.label} href={t.href} className="group cursor-pointer rounded-xl bg-primary-light p-6 text-center transition-colors hover:bg-primary hover:text-white">
              <div className="text-5xl leading-none" aria-hidden>{t.icon}</div>
              <div className="mt-3 font-semibold">{t.label}</div>
              <div className="text-sm text-text-secondary group-hover:text-white/80">{counts[t.key] ?? 0}+ listings</div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
