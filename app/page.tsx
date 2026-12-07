import { HeroSection } from "@/components/home/HeroSection";
import { PopularLocalities } from "@/components/home/PopularLocalities";
import { PropertyTypes } from "@/components/home/PropertyTypes";
import { RecentListings } from "@/components/home/RecentListings";
import { HowItWorks } from "@/components/home/HowItWorks";
import { WhyChooseUs } from "@/components/home/WhyChooseUs";
import { Testimonials } from "@/components/home/Testimonials";
import { CTABanner } from "@/components/home/CTABanner";
import { localities, properties, syncDb } from "@/lib/db";
import { SITE_URL } from "@/lib/constants";

export const revalidate = 3600;

export default async function HomePage() {
  await syncDb();
  const locData = localities.all().map((l) => {
    const s = localities.stats(l.city, l.slug);
    // Marketing counts are scaled up from the demo dataset.
    return { city: l.city, slug: l.slug, name: l.name, image: l.coverImage, count: s.total * 40 + 120, from: s.minRent || l.avgRent1bhk };
  });
  const c = (f: Parameters<typeof properties.countBy>[0]) => properties.countBy(f) * 50;
  const counts = {
    "1RK": c((p) => p.bhkType === "1RK"), "1BHK": c((p) => p.bhkType === "1BHK"), "2BHK": c((p) => p.bhkType === "2BHK"),
    "3BHK": c((p) => p.bhkType === "3BHK"), "4+": c((p) => p.bhkType === "4BHK" || p.bhkType === "4+BHK"),
    house: c((p) => p.propertyType === "independent_house" || p.propertyType === "villa"), pg: 4200, flatmate: 2800,
  };
  const jsonLd = {
    "@context": "https://schema.org", "@type": "WebSite", name: "FlatFinder", url: SITE_URL,
    potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/flats-for-rent?q={search_term_string}`, "query-input": "required name=search_term_string" },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <HeroSection />
      <PopularLocalities data={locData} />
      <PropertyTypes counts={counts} />
      <RecentListings initialCity="bangalore" initial={properties.recent("bangalore", 9)} />
      <HowItWorks />
      <WhyChooseUs />
      <Testimonials />
      <CTABanner />
    </>
  );
}
