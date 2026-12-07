import { Carousel } from "@/components/shared/Carousel";

const ITEMS = [
  { name: "Ananya Gupta", role: "Seeker", city: "Bangalore", rating: 5, text: "Found a 2 BHK in HSR Layout within a week and saved a full month's rent on brokerage. Owners replied on WhatsApp within hours!" },
  { name: "Ramesh Kumar", role: "Owner", city: "Bangalore", rating: 5, text: "Listed my flat for free and got 30+ genuine enquiries. The visit scheduler made it easy to show the flat on weekends." },
  { name: "Mohammed Irfan", role: "Seeker", city: "Hyderabad", rating: 4, text: "The photos matched the actual flat — no surprises. Compare tool helped me decide between three places in Gachibowli." },
  { name: "Sneha Kulkarni", role: "Owner", city: "Pune", rating: 5, text: "Rented out my Baner apartment in 10 days to a lovely family. No brokers calling me non-stop like on other sites." },
  { name: "Arjun Mehta", role: "Seeker", city: "Mumbai", rating: 5, text: "Search alerts are a lifesaver in Mumbai's market. I got notified the moment a flat in Powai matched my budget." },
  { name: "Lakshmi Iyer", role: "Seeker", city: "Chennai", rating: 4, text: "Clean interface, honest listings and the locality guides helped me pick Adyar over Velachery for my commute." },
];

export function Testimonials() {
  return (
    <section className="bg-bg py-16" aria-labelledby="t-h">
      <div className="container-ff">
        <div className="text-center">
          <h2 id="t-h">What Our Users Say</h2>
          <p className="mt-2 text-text-secondary">⭐ 4.7 average from 10,000+ reviews</p>
        </div>
        <div className="mt-10">
          <Carousel autoPlay={5000} label="Testimonials">
            {ITEMS.map((t) => (
              <figure key={t.name} className="relative h-full rounded-xl border border-border bg-surface p-6 shadow-sm">
                <span aria-hidden className="absolute right-5 top-0 font-heading text-6xl leading-none text-primary/20">&ldquo;</span>
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">{t.name.split(" ").map((w) => w[0]).join("")}</span>
                  <figcaption>
                    <div className="font-semibold">{t.name}</div>
                    <div className="text-xs text-text-secondary">{t.role} • {t.city}</div>
                  </figcaption>
                </div>
                <div className="mt-3 text-accent" aria-label={`${t.rating} out of 5 stars`}>{"★".repeat(t.rating)}<span className="text-border-hover">{"★".repeat(5 - t.rating)}</span></div>
                <blockquote className="mt-2 text-sm text-text-secondary">{t.text}</blockquote>
              </figure>
            ))}
          </Carousel>
        </div>
      </div>
    </section>
  );
}
