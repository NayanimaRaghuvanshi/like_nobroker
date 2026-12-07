import type { BHK, Facing, Furnishing, PropertyAge, PropertyType, TenantType } from "./types";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://flatfinder.in";
export const SITE_NAME = "FlatFinder";
export const TAGLINE = "Find Your Perfect Rental Home — Zero Brokerage";

export const BHK_OPTIONS: { value: BHK; label: string }[] = [
  { value: "1RK", label: "1 RK" },
  { value: "1BHK", label: "1 BHK" },
  { value: "2BHK", label: "2 BHK" },
  { value: "3BHK", label: "3 BHK" },
  { value: "4BHK", label: "4 BHK" },
  { value: "4+BHK", label: "4+ BHK" },
];
export const bhkLabel = (b: BHK) => BHK_OPTIONS.find((o) => o.value === b)?.label ?? b;
export const bhkRooms = (b: BHK) => ({ "1RK": 1, "1BHK": 1, "2BHK": 2, "3BHK": 3, "4BHK": 4, "4+BHK": 5 })[b];

export const FURNISHING_OPTIONS: { value: Furnishing; label: string }[] = [
  { value: "furnished", label: "Furnished" },
  { value: "semi_furnished", label: "Semi-Furnished" },
  { value: "unfurnished", label: "Unfurnished" },
];
export const furnishingLabel = (f: Furnishing) => FURNISHING_OPTIONS.find((o) => o.value === f)?.label ?? f;

export const PROPERTY_TYPES: { value: PropertyType; label: string; icon: string }[] = [
  { value: "apartment", label: "Apartment/Flat", icon: "🏢" },
  { value: "independent_house", label: "Independent House", icon: "🏡" },
  { value: "builder_floor", label: "Builder Floor", icon: "🏘️" },
  { value: "villa", label: "Villa", icon: "🏰" },
  { value: "pg", label: "PG/Hostel", icon: "🛏️" },
];
export const propertyTypeLabel = (t: PropertyType) =>
  ({ apartment: "Apartment", independent_house: "Independent House", builder_floor: "Builder Floor", villa: "Villa", pg: "PG/Hostel" })[t];

export const FACING_OPTIONS: { value: Facing; label: string }[] = [
  { value: "N", label: "North" },
  { value: "S", label: "South" },
  { value: "E", label: "East" },
  { value: "W", label: "West" },
  { value: "NE", label: "North-East" },
  { value: "NW", label: "North-West" },
  { value: "SE", label: "South-East" },
  { value: "SW", label: "South-West" },
];
export const facingLabel = (f: Facing) => FACING_OPTIONS.find((o) => o.value === f)?.label ?? f;

export const AGE_OPTIONS: { value: PropertyAge; label: string }[] = [
  { value: "new", label: "New (< 1 yr)" },
  { value: "1-3", label: "1-3 yr" },
  { value: "3-5", label: "3-5 yr" },
  { value: "5-10", label: "5-10 yr" },
  { value: "10+", label: "10+ yr" },
];
export const ageLabel = (a: PropertyAge) => AGE_OPTIONS.find((o) => o.value === a)?.label ?? a;

export const TENANT_OPTIONS: { value: TenantType; label: string }[] = [
  { value: "family", label: "Family" },
  { value: "bachelor_male", label: "Bachelor Male" },
  { value: "bachelor_female", label: "Bachelor Female" },
  { value: "working_professional", label: "Working Professional" },
  { value: "company", label: "Company Lease" },
];
export const tenantLabel = (t: TenantType) => TENANT_OPTIONS.find((o) => o.value === t)?.label ?? t;

export const FLOOR_OPTIONS = [
  { value: "0", label: "Ground" },
  { value: "1-3", label: "1–3" },
  { value: "4-7", label: "4–7" },
  { value: "8-12", label: "8–12" },
  { value: "13+", label: "13+" },
];

export const AVAILABILITY_OPTIONS = [
  { value: "immediate", label: "Immediate" },
  { value: "15", label: "Within 15 days" },
  { value: "30", label: "Within 30 days" },
  { value: "any", label: "Any" },
] as const;

/** Amenity keys shared by filters, the property form and the detail page. */
export const AMENITIES: { value: string; label: string }[] = [
  { value: "parking", label: "Parking" },
  { value: "gym", label: "Gym" },
  { value: "pool", label: "Swimming Pool" },
  { value: "lift", label: "Lift" },
  { value: "security", label: "24/7 Security" },
  { value: "power_backup", label: "Power Backup" },
  { value: "water_supply", label: "24/7 Water Supply" },
  { value: "clubhouse", label: "Clubhouse" },
  { value: "gas_pipeline", label: "Piped Gas" },
  { value: "intercom", label: "Intercom" },
  { value: "cctv", label: "CCTV" },
  { value: "play_area", label: "Children's Play Area" },
  { value: "visitor_parking", label: "Visitor Parking" },
  { value: "rainwater", label: "Rainwater Harvesting" },
];
export const amenityLabel = (a: string) => AMENITIES.find((o) => o.value === a)?.label ?? a;

export const FURNISHING_ITEMS: { value: string; label: string; countable?: boolean }[] = [
  { value: "wardrobe", label: "Wardrobe", countable: true },
  { value: "ac", label: "AC", countable: true },
  { value: "bed", label: "Bed", countable: true },
  { value: "sofa", label: "Sofa" },
  { value: "tv", label: "TV", countable: true },
  { value: "fridge", label: "Refrigerator" },
  { value: "washing_machine", label: "Washing Machine" },
  { value: "dining_table", label: "Dining Table" },
  { value: "microwave", label: "Microwave" },
  { value: "geyser", label: "Geyser", countable: true },
  { value: "modular_kitchen", label: "Modular Kitchen" },
  { value: "curtains", label: "Curtains" },
];

export const PHOTO_LABELS = [
  "Living Room",
  "Bedroom 1",
  "Bedroom 2",
  "Kitchen",
  "Bathroom",
  "Balcony",
  "Society Exterior",
  "Parking",
];

export const SORT_OPTIONS = [
  { value: "relevance", label: "Relevance" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest First" },
  { value: "area_asc", label: "Area: Small to Large" },
] as const;

export const LOCK_IN_OPTIONS = [0, 3, 6, 11, 12];

export const OWNER_PLANS = [
  {
    id: "free", name: "Free", monthly: 0, cta: "Get Started",
    features: { Listings: "1", "Photos per listing": "5", "Video tours": false, "Featured placement": false, "Boost every 3 days": false, "Enquiry analytics": "Basic", "Priority support": false },
  },
  {
    id: "basic", name: "Basic", monthly: 999, cta: "Subscribe",
    features: { Listings: "3", "Photos per listing": "15", "Video tours": false, "Featured placement": false, "Boost every 3 days": false, "Enquiry analytics": "Detailed", "Priority support": true },
  },
  {
    id: "premium", name: "Premium", monthly: 2499, cta: "Subscribe", popular: true,
    features: { Listings: "10", "Photos per listing": "20", "Video tours": true, "Featured placement": true, "Boost every 3 days": true, "Enquiry analytics": "Full", "Priority support": true },
  },
  {
    id: "enterprise", name: "Enterprise", monthly: 4999, cta: "Subscribe",
    features: { Listings: "Unlimited", "Photos per listing": "20", "Video tours": true, "Featured placement": true, "Boost every 3 days": true, "Enquiry analytics": "Full + API", "Priority support": "Dedicated manager" },
  },
] as const;

export const SEEKER_PLANS = [
  {
    id: "free", name: "Free", monthly: 0, cta: "Get Started",
    features: { "Owner contacts/month": "3", "Search alerts": "1", "Compare tool": false, "Early access listings": false, "Priority support": false },
  },
  {
    id: "basic", name: "Basic", monthly: 499, cta: "Subscribe", popular: true,
    features: { "Owner contacts/month": "15", "Search alerts": "5", "Compare tool": true, "Early access listings": true, "Priority support": true },
  },
  {
    id: "unlimited", name: "Unlimited", monthly: 1499, cta: "Subscribe",
    features: { "Owner contacts/month": "Unlimited", "Search alerts": "Unlimited", "Compare tool": true, "Early access listings": true, "Priority support": true },
  },
] as const;
