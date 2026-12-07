import Link from "next/link";

export function CTABanner() {
  return (
    <div className="container-ff mb-16">
      <section className="flex flex-col items-start gap-6 rounded-2xl bg-primary px-6 py-12 text-white md:px-10 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h2 className="text-white">Ready to find your next home?</h2>
          <p className="mt-2 text-white/80">Join 1,00,000+ tenants and owners renting the smarter way — zero brokerage.</p>
        </div>
        <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row">
          <Link href="/flats-for-rent" className="btn bg-white px-6 py-3 text-primary hover:bg-primary-light">Search Flats</Link>
          <Link href="/post-property" className="btn border-2 border-white px-6 py-3 text-white hover:bg-white/10">List Your Property — Free</Link>
        </div>
      </section>
    </div>
  );
}
