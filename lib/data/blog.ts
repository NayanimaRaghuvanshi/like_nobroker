export interface Post { slug: string; title: string; excerpt: string; category: string; date: string; readMins: number; image: string; body: string[] }

const img = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=70`;

export const POSTS: Post[] = [
  {
    slug: "rent-affordability-calculator", title: "How Much Rent Can You Afford? A Simple Calculator", category: "Tenant Guides", date: "2026-11-28", readMins: 4,
    image: img("1554995207-c18c203602cb"),
    excerpt: "The 30% rule, deposits and hidden monthly costs — work out a budget that won't stretch you thin.",
    body: [
      "A common rule of thumb is to keep rent at or below 30% of your monthly take-home pay. If you earn ₹80,000 a month, that means rent of up to about ₹24,000.",
      "Remember to add maintenance (typically 5–15% of rent), electricity, internet and commute costs. A slightly cheaper flat further away can end up costing more once you factor in daily travel.",
      "Plan for the security deposit too — in most Indian cities it ranges from 2 to 10 months of rent. Bangalore is at the higher end, while Pune and Hyderabad usually ask for 2–3 months.",
    ],
  },
  {
    slug: "rental-agreement-checklist", title: "Rental Agreement Checklist: 12 Clauses to Read Before You Sign", category: "Legal", date: "2026-11-15", readMins: 6,
    image: img("1450101499163-c8848c66ca85"),
    excerpt: "Lock-in, notice period, maintenance and deposit refunds — what to check in an 11-month agreement.",
    body: [
      "Most residential leases in India run for 11 months to avoid mandatory registration. Check the lock-in period carefully: leaving early during lock-in usually means paying rent for the remaining months.",
      "Make sure the agreement specifies who pays maintenance, how much of the deposit is refundable, and the timeline for refunds after you move out.",
      "Always get an inventory list of furnishings signed by both parties — it prevents disputes about damage when you leave.",
    ],
  },
  {
    slug: "best-localities-bangalore-it-professionals", title: "Best Localities in Bangalore for IT Professionals (2026)", category: "Locality Guides", date: "2026-10-30", readMins: 7,
    image: img("1596176530529-78163a4f7af2"),
    excerpt: "From HSR Layout to Whitefield — where to live for the shortest commute to Bangalore's tech parks.",
    body: [
      "HSR Layout and Koramangala remain favourites for their cafés, nightlife and proximity to Outer Ring Road tech parks.",
      "If you work in Whitefield or ITPL, Marathahalli and Whitefield itself offer newer gated communities at lower rents.",
      "Electronic City is the most affordable option for those working at the Infosys or Wipro campuses, with 2 BHKs starting well under ₹20,000.",
    ],
  },
  {
    slug: "owner-tips-rent-faster", title: "7 Tips to Rent Out Your Flat Faster — Without a Broker", category: "Owner Guides", date: "2026-10-12", readMins: 5,
    image: img("1600585154340-be6161a56a0c"),
    excerpt: "Great photos, honest pricing and quick replies: what actually gets your listing rented.",
    body: [
      "Listings with 10 or more real photos get roughly three times as many enquiries. Shoot in daylight, open all curtains and capture every room.",
      "Price within 5% of similar flats in your locality — FlatFinder's locality guides show current averages.",
      "Reply to enquiries within a couple of hours. Owners who respond quickly close deals much faster.",
    ],
  },
];
