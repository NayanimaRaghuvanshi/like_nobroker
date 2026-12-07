import { BadgeCheck, Ban, Camera, MessageCircle } from "lucide-react";

const FEATURES = [
  { Icon: Ban, title: "Zero Brokerage", desc: "No hidden charges or commissions" },
  { Icon: BadgeCheck, title: "Verified Listings", desc: "Every listing verified by our team" },
  { Icon: Camera, title: "Real Photos Only", desc: "No stock images — actual flat photos" },
  { Icon: MessageCircle, title: "Direct Owner Contact", desc: "WhatsApp or call — no middlemen" },
];

export function WhyChooseUs() {
  return (
    <section className="bg-primary-light py-16" aria-labelledby="why-h">
      <div className="container-ff">
        <h2 id="why-h" className="text-center">Why Choose FlatFinder</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {FEATURES.map(({ Icon, title, desc }) => (
            <div key={title} className="rounded-xl bg-surface p-6 text-center shadow-sm">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10"><Icon className="h-8 w-8 text-primary" /></div>
              <h3 className="mt-4 font-sans text-base font-semibold lg:text-base">{title}</h3>
              <p className="mt-2 text-sm text-text-secondary">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
