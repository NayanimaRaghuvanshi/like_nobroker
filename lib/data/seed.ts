/**
 * Deterministic demo data. Used by the in-memory store (lib/db.ts) and by
 * prisma/seed.ts to populate a real Postgres database.
 */
import type {
  BHK, Enquiry, Facing, FlatmateProfile, Furnishing, Locality, PGListing, Property, PropertyAge,
  PropertyType, Review, SearchAlert, TenantType, User,
} from "../types";
import { AMENITIES, FURNISHING_ITEMS, PHOTO_LABELS, bhkLabel } from "../constants";
import { mulberry32, slugify } from "../utils";
import { CITIES, EXTERIOR_PHOTOS, INTERIOR_PHOTOS, LOCALITY_SEED, OWNER_NAMES, SOCIETY_NAMES, photoUrl } from "./geo";

/** Fixed "now" for seed timestamps relative offsets; real now is used so data stays fresh. */
const NOW = Date.now();
const daysAgo = (d: number) => new Date(NOW - d * 86400000).toISOString();

export const DEMO_OWNER_PHONE = "9876543210";
export const DEMO_SEEKER_PHONE = "9123456789";
export const DEMO_ADMIN_PHONE = "9000000000";

export function seedUsers(): User[] {
  const owners: User[] = OWNER_NAMES.map((name, i) => ({
    id: `u-owner-${i + 1}`,
    phone: i === 0 ? DEMO_OWNER_PHONE : `98${String(40000000 + i * 1234567).slice(0, 8)}`,
    name,
    email: `${slugify(name).replace(/-/g, ".")}@example.com`,
    role: "owner",
    phoneVerified: true,
    avatarUrl: null,
    subscriptionPlan: i === 0 ? "premium" : "free",
    createdAt: daysAgo(200 - i * 10),
  }));
  return [
    ...owners,
    {
      id: "u-seeker-1", phone: DEMO_SEEKER_PHONE, name: "Priya Sharma", email: "priya@example.com",
      role: "seeker", phoneVerified: true, avatarUrl: null, subscriptionPlan: "free", createdAt: daysAgo(40),
    },
    {
      id: "u-admin", phone: DEMO_ADMIN_PHONE, name: "FlatFinder Admin", email: "admin@example.com",
      role: "admin", phoneVerified: true, avatarUrl: null, subscriptionPlan: "enterprise", createdAt: daysAgo(400),
    },
  ];
}

const LOCALITY_BLURBS = [
  "is one of the most sought-after residential neighbourhoods in the city, known for its tree-lined streets, buzzing cafés and easy access to major tech parks.",
  "offers a balanced mix of gated communities and independent homes, with excellent schools, hospitals and supermarkets within walking distance.",
  "has grown rapidly over the last decade into a self-sufficient hub, popular with young professionals thanks to its proximity to offices and nightlife.",
  "is a well-established, family-friendly locality with large parks, good public transport and a strong community feel.",
];

export function seedLocalities(): Locality[] {
  const out: Locality[] = [];
  for (const city of CITIES) {
    LOCALITY_SEED[city.slug].forEach(([name, lat, lng, base], i) => {
      const r = mulberry32(lat * 1000 + lng);
      out.push({
        id: `loc-${city.slug}-${slugify(name)}`,
        city: city.slug,
        name,
        slug: slugify(name),
        lat,
        lng,
        description: `${name} ${LOCALITY_BLURBS[i % LOCALITY_BLURBS.length]} Rents for a 2 BHK typically start around ₹${Math.round(base * 0.75 / 1000)}K, and the area is well connected to the rest of ${city.name} by road and public transport.\n\nResidents appreciate the range of dining options, weekend markets and green spaces, while working professionals value the short commute to nearby business districts.`,
        safetyScore: Math.round((3.6 + r() * 1.3) * 10) / 10,
        commute: [
          { place: "Nearest Metro", mode: "Walk / Auto", time: `${5 + Math.floor(r() * 15)} min`, distance: `${(0.5 + r() * 2.5).toFixed(1)} km` },
          { place: "Bus Stop", mode: "Walk", time: `${2 + Math.floor(r() * 6)} min`, distance: `${(0.1 + r() * 0.6).toFixed(1)} km` },
          { place: "Major IT Park", mode: "Car", time: `${15 + Math.floor(r() * 30)} min`, distance: `${(3 + r() * 12).toFixed(1)} km` },
          { place: "Airport", mode: "Car", time: `${35 + Math.floor(r() * 40)} min`, distance: `${(12 + r() * 25).toFixed(0)} km` },
          { place: "Railway Station", mode: "Car", time: `${20 + Math.floor(r() * 25)} min`, distance: `${(5 + r() * 12).toFixed(1)} km` },
        ],
        amenityCounts: {
          restaurants: 80 + Math.floor(r() * 400),
          schools: 10 + Math.floor(r() * 40),
          hospitals: 5 + Math.floor(r() * 25),
          parks: 3 + Math.floor(r() * 15),
        },
        nearby: [
          { type: "metro", name: `${name} Metro`, distance: `${(0.4 + r() * 2).toFixed(1)} km` },
          { type: "hospital", name: ["Apollo Clinic", "Manipal Hospital", "Fortis", "Cloudnine"][i % 4], distance: `${(0.5 + r() * 3).toFixed(1)} km` },
          { type: "school", name: ["DPS", "Kendriya Vidyalaya", "Ryan International", "National Public School"][i % 4], distance: `${(0.3 + r() * 2).toFixed(1)} km` },
          { type: "supermarket", name: ["DMart", "More Supermarket", "Star Bazaar", "Nature's Basket"][i % 4], distance: `${(0.2 + r() * 1.5).toFixed(1)} km` },
          { type: "itpark", name: ["Tech Park", "Business Bay", "Cyber Towers", "IT SEZ"][i % 4], distance: `${(2 + r() * 8).toFixed(1)} km` },
          { type: "restaurant", name: ["Third Wave Coffee", "Social", "Truffles", "Meghana Foods"][i % 4], distance: `${(0.1 + r() * 1).toFixed(1)} km` },
        ],
        avgRent1bhk: Math.round((base * 0.58) / 500) * 500,
        avgRent2bhk: base,
        avgRent3bhk: Math.round((base * 1.45) / 500) * 500,
        coverImage: photoUrl(EXTERIOR_PHOTOS[i % EXTERIOR_PHOTOS.length], 900),
      });
    });
  }
  return out;
}

const BHKS: BHK[] = ["1RK", "1BHK", "1BHK", "2BHK", "2BHK", "2BHK", "3BHK", "3BHK", "4BHK", "4+BHK"];
const BHK_RENT: Record<BHK, number> = { "1RK": 0.35, "1BHK": 0.58, "2BHK": 1, "3BHK": 1.45, "4BHK": 2, "4+BHK": 2.6 };
const BHK_AREA: Record<BHK, [number, number]> = {
  "1RK": [300, 450], "1BHK": [500, 700], "2BHK": [900, 1250], "3BHK": [1350, 1800], "4BHK": [2000, 2600], "4+BHK": [2800, 4200],
};
const TYPES: PropertyType[] = ["apartment", "apartment", "apartment", "apartment", "independent_house", "builder_floor", "villa"];
const FURNISH: Furnishing[] = ["furnished", "semi_furnished", "semi_furnished", "unfurnished"];
const FACINGS: Facing[] = ["N", "S", "E", "W", "NE", "NW", "SE", "SW"];
const AGES: PropertyAge[] = ["new", "1-3", "3-5", "5-10", "10+"];
const TENANTS: TenantType[] = ["family", "bachelor_male", "bachelor_female", "working_professional", "company"];

const DESCRIPTIONS = [
  "Spacious and well-ventilated home in a peaceful gated society. Plenty of natural light, cross ventilation and a large balcony overlooking greenery. Close to schools, supermarkets and the main road. Ideal for families or working professionals looking for a calm neighbourhood.",
  "Freshly painted flat with modular kitchen, wooden wardrobes and premium fittings. The society has 24/7 security, power backup and a well-maintained clubhouse. Walking distance to cafés, gyms and public transport.",
  "Bright corner unit with excellent airflow and an open view. Covered parking, 24-hour water supply and a friendly community. The owner stays nearby and is responsive for any maintenance needs.",
];

let seq = 1000;
export function seedProperties(owners: User[]): Property[] {
  const r = mulberry32(42);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(r() * arr.length)];
  const out: Property[] = [];
  seq = 1000;
  for (const city of CITIES) {
    LOCALITY_SEED[city.slug].forEach(([locName, lat, lng, base, pin]) => {
      const count = 5 + Math.floor(r() * 5);
      for (let i = 0; i < count; i++) {
        const bhk = pick(BHKS);
        const propertyType = bhk === "1RK" ? "apartment" : pick(TYPES);
        const [aMin, aMax] = BHK_AREA[bhk];
        const area = Math.round((aMin + r() * (aMax - aMin)) / 10) * 10;
        const rent = Math.max(5000, Math.round((base * BHK_RENT[bhk] * (0.8 + r() * 0.45)) / 500) * 500);
        const furnishing = pick(FURNISH);
        const totalFloors = propertyType === "apartment" ? 4 + Math.floor(r() * 20) : 1 + Math.floor(r() * 3);
        const floor = Math.floor(r() * (totalFloors + 1));
        const society = propertyType === "apartment" ? pick(SOCIETY_NAMES) : null;
        const id = `p${++seq}`;
        const owner = owners[Math.floor(r() * owners.length)];
        const photoStart = Math.floor(r() * INTERIOR_PHOTOS.length);
        const nPhotos = 5 + Math.floor(r() * 4);
        const photos = Array.from({ length: nPhotos }, (_, k) =>
          k === nPhotos - 1
            ? { url: photoUrl(EXTERIOR_PHOTOS[(photoStart + k) % EXTERIOR_PHOTOS.length]), label: "Society Exterior" }
            : { url: photoUrl(INTERIOR_PHOTOS[(photoStart + k) % INTERIOR_PHOTOS.length]), label: PHOTO_LABELS[k % 6] },
        );
        const furnishingItems: Record<string, number> = {};
        if (furnishing !== "unfurnished") {
          for (const it of FURNISHING_ITEMS) {
            const has = furnishing === "furnished" ? r() < 0.85 : r() < 0.35 || ["wardrobe", "geyser", "modular_kitchen"].includes(it.value);
            if (has) furnishingItems[it.value] = it.countable ? 1 + Math.floor(r() * 2) : 1;
          }
        }
        const amenities = AMENITIES.filter(() => r() < (propertyType === "apartment" ? 0.6 : 0.25)).map((a) => a.value);
        const tenants = TENANTS.filter(() => r() < 0.45);
        const created = r() < 0.08 ? r() * 0.9 : r() * 60;
        const immediate = r() < 0.55;
        const slug = slugify(`${bhkLabel(bhk)} ${propertyType === "apartment" ? "flat" : propertyType.replace("_", " ")} for rent in ${locName} ${city.name}`);
        out.push({
          id,
          ref: `FF-${seq}`,
          ownerId: owner.id,
          slug,
          status: r() < 0.06 ? "pending" : "active",
          propertyType,
          bhkType: bhk,
          builtUpArea: area,
          floorNumber: floor,
          totalFloors,
          propertyAge: pick(AGES),
          facing: pick(FACINGS),
          bathrooms: Math.min(4, Math.max(1, Math.round(bhk === "1RK" ? 1 : parseInt(bhk) || 4))),
          balconies: Math.floor(r() * 3),
          city: city.slug,
          locality: slugify(locName),
          societyName: society,
          addressLine: society ? `${society}, ${locName}` : `${Math.floor(r() * 30) + 1}th Cross, ${locName}`,
          pinCode: pin,
          lat: lat + (r() - 0.5) * 0.02,
          lng: lng + (r() - 0.5) * 0.02,
          monthlyRent: rent,
          maintenance: r() < 0.2 ? 0 : Math.round((rent * (0.06 + r() * 0.1)) / 100) * 100,
          maintenanceIncluded: r() < 0.2,
          securityDeposit: rent * pick([2, 3, 5, 6, 10]),
          lockInMonths: pick([0, 6, 11, 11, 12]),
          availableFrom: immediate ? null : new Date(NOW + Math.floor(r() * 40) * 86400000).toISOString().slice(0, 10),
          availableImmediately: immediate,
          furnishing,
          furnishingItems,
          preferredTenant: tenants.length ? tenants : ["family"],
          petsAllowed: r() < 0.3,
          nonVegAllowed: r() < 0.75,
          smokingAllowed: r() < 0.15,
          parking: pick(["none", "bike", "car", "both"] as const),
          photos,
          videoUrl: null,
          floorPlanUrl: null,
          amenities,
          description: r() < 0.85 ? pick(DESCRIPTIONS) : null,
          viewCount: 20 + Math.floor(r() * 900),
          enquiryCount: Math.floor(r() * 50),
          shortlistCount: Math.floor(r() * 30),
          isVerified: r() < 0.65,
          isBoosted: r() < 0.12,
          contactPreference: r() < 0.7 ? "show_phone" : "whatsapp_only",
          createdAt: daysAgo(created),
          updatedAt: daysAgo(created),
        });
      }
    });
  }
  // Keep the demo owner's dashboard manageable: 6 listings, the rest spread across other owners.
  let kept = 0;
  out.forEach((p, i) => {
    if (p.ownerId !== owners[0].id) return;
    if (kept++ >= 6) p.ownerId = owners[1 + (i % (owners.length - 1))].id;
  });
  return out;
}

export function seedEnquiries(properties: Property[]): Enquiry[] {
  const owned = properties.filter((p) => p.ownerId === "u-owner-1").slice(0, 6);
  const msgs = [
    "Hi, is the flat still available? I'd like to visit this weekend.",
    "Is the rent negotiable? We are a family of 3 and can move in immediately.",
    "Can you share more photos of the kitchen and bathrooms?",
    "Is parking available for a car? Looking for a long-term rental.",
  ];
  const statuses: Enquiry["status"][] = ["sent", "responded", "visit_scheduled", "sent", "closed", "viewed"];
  const profiles = [
    { occupation: "Working Professional", household: "Family of 2", budget: "₹15K–₹20K", moveIn: "Immediate" },
    { occupation: "Software Engineer", household: "Single", budget: "₹20K–₹25K", moveIn: "Within 15 days" },
    { occupation: "Doctor", household: "Family of 4", budget: "₹30K–₹40K", moveIn: "Next month" },
  ];
  return owned.flatMap((p, i) => [
    {
      id: `enq-${i}-a`, seekerId: "u-seeker-1", propertyId: p.id, ownerId: p.ownerId,
      message: msgs[i % msgs.length], channel: "whatsapp" as const, status: statuses[i % statuses.length],
      visitDate: statuses[i % statuses.length] === "visit_scheduled" ? new Date(NOW + 2 * 86400000).toISOString().slice(0, 10) : null,
      visitTime: statuses[i % statuses.length] === "visit_scheduled" ? "15:00" : null,
      seekerProfile: profiles[i % profiles.length], createdAt: daysAgo(i * 0.7 + 0.1),
    },
  ]);
}

export function seedAlerts(): SearchAlert[] {
  return [
    {
      id: "alert-1", userId: "u-seeker-1", city: "bangalore", localities: ["koramangala"], bhkTypes: ["2BHK"],
      minBudget: 15000, maxBudget: 35000, furnishing: ["semi_furnished"], isActive: true,
      channels: { email: true, push: true, whatsapp: false }, createdAt: daysAgo(10),
    },
  ];
}

const REVIEW_TEXTS = [
  { t: "Great neighbourhood with everything nearby. Traffic during peak hours can be painful, but weekends are lovely.", pros: ["Cafés & restaurants", "Safe at night"], cons: ["Peak-hour traffic"] },
  { t: "Lived here for two years with my family. Schools and hospitals are close by and the parks are well maintained.", pros: ["Family friendly", "Green spaces"], cons: ["Rents rising fast"] },
  { t: "Perfect for working professionals — short commute and lots of food options. Water supply is reliable in most societies.", pros: ["Short commute", "Food options"], cons: ["Parking is tight"] },
];
export function seedReviews(localities: Locality[]): Review[] {
  const names = ["Arjun M.", "Sneha K.", "Rahul P.", "Divya S.", "Karthik R."];
  return localities.flatMap((l, i) =>
    REVIEW_TEXTS.map((rt, j) => ({
      id: `rev-${l.id}-${j}`, userName: names[(i + j) % names.length], localityId: l.id,
      rating: 3 + ((i + j) % 3), text: rt.t, pros: rt.pros, cons: rt.cons,
      livedDuration: ["1 year", "2 years", "6 months"][j], createdAt: daysAgo(10 + j * 20 + i),
    })),
  );
}

export function seedPGs(localities: Locality[]): PGListing[] {
  const r = mulberry32(7);
  const names = ["Stanza Living", "Zolo Stays", "Comfort PG", "Urban Nest", "Homely Stay", "Sai Krupa PG", "Elite Residency"];
  return localities.flatMap((l, i) =>
    Array.from({ length: 2 }, (_, k) => {
      const gender = (["male", "female", "unisex"] as const)[(i + k) % 3];
      const sharing = (["single", "double", "triple", "quad"] as const).filter(() => r() < 0.6);
      return {
        id: `pg-${l.id}-${k}`,
        name: `${names[(i + k) % names.length]} ${l.name}`,
        city: l.city,
        locality: l.slug,
        gender,
        sharing: sharing.length ? sharing : ["double"],
        meals: (["with", "without", "optional"] as const)[Math.floor(r() * 3)],
        attachedBathroom: r() < 0.6,
        priceFrom: Math.round((5000 + r() * 15000) / 500) * 500,
        photos: [0, 1, 2].map((n) => photoUrl(INTERIOR_PHOTOS[(i + k + n * 3) % INTERIOR_PHOTOS.length], 800)),
        amenities: ["WiFi", "Housekeeping", "Laundry", "Power Backup", "AC", "Gym"].filter(() => r() < 0.6),
        isVerified: r() < 0.7,
        createdAt: daysAgo(r() * 30),
      } satisfies PGListing;
    }),
  );
}

export function seedFlatmates(localities: Locality[]): FlatmateProfile[] {
  const r = mulberry32(99);
  const people = [
    ["Aditya", "male", "Product Designer"], ["Meera", "female", "Data Analyst"], ["Rohan", "male", "Software Engineer"],
    ["Ananya", "female", "Marketing Manager"], ["Siddharth", "male", "Chartered Accountant"], ["Ishita", "female", "UX Researcher"],
    ["Kabir", "male", "Startup Founder"], ["Tanvi", "female", "Doctor"],
  ] as const;
  const tags = ["Vegetarian", "Non-veg", "Early riser", "Night owl", "Pet owner", "Non-smoker", "Fitness enthusiast", "Works from home", "Loves cooking", "Introvert", "Social"];
  return localities.flatMap((l, i) =>
    Array.from({ length: 2 }, (_, k) => {
      const [name, gender, occupation] = people[(i * 2 + k) % people.length];
      const min = Math.round((8000 + r() * 12000) / 1000) * 1000;
      const kind = (i + k) % 2 === 0 ? "have_room" : "need_room";
      return {
        id: `fm-${l.id}-${k}`,
        kind,
        name,
        age: 22 + Math.floor(r() * 12),
        gender,
        occupation,
        city: l.city,
        locality: l.slug,
        budgetMin: min,
        budgetMax: min + 5000 + Math.round(r() * 5) * 1000,
        photo: null,
        lifestyle: tags.filter(() => r() < 0.3).slice(0, 4),
        roomRent: kind === "have_room" ? min + 2000 : undefined,
        bhk: kind === "have_room" ? (["2BHK", "3BHK"] as const)[k % 2] : undefined,
        about: kind === "have_room"
          ? `Looking for a flatmate for a private room in my ${l.name} flat. Fully furnished common areas, maid and cook available.`
          : `Relocating to ${l.name} for work. Clean, quiet and respectful — happy to split chores and bills.`,
        createdAt: daysAgo(r() * 20),
      } satisfies FlatmateProfile;
    }),
  );
}
