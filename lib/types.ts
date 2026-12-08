export type Role = "seeker" | "owner" | "both" | "admin";
export type BHK = "1RK" | "1BHK" | "2BHK" | "3BHK" | "4BHK" | "4+BHK";
export type PropertyType = "apartment" | "independent_house" | "builder_floor" | "villa" | "pg";
export type Furnishing = "furnished" | "semi_furnished" | "unfurnished";
export type Facing = "N" | "S" | "E" | "W" | "NE" | "NW" | "SE" | "SW";
export type PropertyAge = "new" | "1-3" | "3-5" | "5-10" | "10+";
export type ListingStatus = "active" | "pending" | "rejected" | "deactivated" | "rented";
export type TenantType = "family" | "bachelor_male" | "bachelor_female" | "working_professional" | "company";

export interface User {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: Role;
  phoneVerified: boolean;
  avatarUrl: string | null;
  subscriptionPlan: "free" | "basic" | "premium" | "enterprise" | "unlimited";
  createdAt: string;
  /** scrypt hash; never sent to the browser. Accounts without one can't log in until a password is set. */
  passwordHash?: string | null;
}

export interface Photo {
  url: string;
  label?: string;
}

export interface Property {
  id: string;
  ref: string; // human-friendly reference: FF-1234
  ownerId: string;
  slug: string;
  status: ListingStatus;
  propertyType: PropertyType;
  bhkType: BHK;
  builtUpArea: number;
  floorNumber: number;
  totalFloors: number;
  propertyAge: PropertyAge;
  facing: Facing;
  bathrooms: number;
  balconies: number;
  city: string; // city slug
  locality: string; // locality slug
  societyName: string | null;
  addressLine: string | null;
  pinCode: string;
  lat: number;
  lng: number;
  monthlyRent: number;
  maintenance: number;
  maintenanceIncluded: boolean;
  securityDeposit: number;
  lockInMonths: number;
  availableFrom: string | null;
  availableImmediately: boolean;
  furnishing: Furnishing;
  furnishingItems: Record<string, number>;
  preferredTenant: TenantType[];
  petsAllowed: boolean;
  nonVegAllowed: boolean;
  smokingAllowed: boolean;
  parking: "none" | "bike" | "car" | "both";
  photos: Photo[];
  videoUrl: string | null;
  floorPlanUrl: string | null;
  amenities: string[];
  description: string | null;
  viewCount: number;
  enquiryCount: number;
  shortlistCount: number;
  isVerified: boolean;
  isBoosted: boolean;
  contactPreference: "show_phone" | "whatsapp_only";
  createdAt: string;
  updatedAt: string;
}

export interface Locality {
  id: string;
  city: string;
  name: string;
  slug: string;
  lat: number;
  lng: number;
  description: string;
  safetyScore: number;
  commute: { place: string; mode: string; time: string; distance: string }[];
  amenityCounts: { restaurants: number; schools: number; hospitals: number; parks: number };
  nearby: { type: string; name: string; distance: string }[];
  avgRent1bhk: number;
  avgRent2bhk: number;
  avgRent3bhk: number;
  coverImage: string;
}

export interface City {
  slug: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  image: string;
}

export type EnquiryStatus = "sent" | "viewed" | "responded" | "visit_scheduled" | "closed" | "declined";

export interface Enquiry {
  id: string;
  seekerId: string;
  propertyId: string;
  ownerId: string;
  message: string;
  channel: "whatsapp" | "call" | "visit" | "form";
  status: EnquiryStatus;
  visitDate: string | null;
  visitTime: string | null;
  seekerProfile?: { occupation: string; household: string; budget: string; moveIn: string };
  createdAt: string;
}

export interface SearchAlert {
  id: string;
  userId: string;
  city: string;
  localities: string[];
  bhkTypes: BHK[];
  minBudget: number | null;
  maxBudget: number | null;
  furnishing: Furnishing[];
  isActive: boolean;
  channels: { email: boolean; push: boolean; whatsapp: boolean };
  createdAt: string;
}

export interface Review {
  id: string;
  userName: string;
  localityId: string;
  rating: number;
  text: string;
  pros: string[];
  cons: string[];
  livedDuration: string;
  createdAt: string;
}

export interface PGListing {
  id: string;
  name: string;
  city: string;
  locality: string;
  gender: "male" | "female" | "unisex";
  sharing: ("single" | "double" | "triple" | "quad")[];
  meals: "with" | "without" | "optional";
  attachedBathroom: boolean;
  priceFrom: number;
  photos: string[];
  amenities: string[];
  isVerified: boolean;
  createdAt: string;
}

export interface FlatmateProfile {
  id: string;
  kind: "have_room" | "need_room";
  name: string;
  age: number;
  gender: "male" | "female";
  occupation: string;
  city: string;
  locality: string;
  budgetMin: number;
  budgetMax: number;
  photo: string | null;
  lifestyle: string[];
  roomRent?: number;
  bhk?: BHK;
  about: string;
  createdAt: string;
}

export interface SearchParams {
  city?: string;
  locality?: string;
  bhk?: BHK[];
  minRent?: number;
  maxRent?: number;
  furnishing?: Furnishing[];
  availability?: "immediate" | "15" | "30" | "any";
  tenant?: TenantType[];
  amenities?: string[];
  floor?: string[];
  facing?: Facing[];
  age?: PropertyAge[];
  type?: PropertyType[];
  sort?: "relevance" | "price_asc" | "price_desc" | "newest" | "area_asc";
  page?: number;
  perPage?: number;
  q?: string;
}

export interface SearchResult {
  items: Property[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}
