import { z } from "zod";

export const phoneSchema = z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number");
export const pinSchema = z.string().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code");

export const passwordSchema = z.string().min(6, "Password must be at least 6 characters").max(100, "Password is too long");
export const loginSchema = z.object({ phone: phoneSchema, password: z.string().min(1, "Enter your password").max(100) });
export const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  phone: phoneSchema,
  password: passwordSchema,
  email: z.union([z.literal(""), z.string().email("Enter a valid email")]).optional(),
  role: z.enum(["seeker", "owner", "both"]),
});
export const changePasswordSchema = z.object({ currentPassword: z.string().max(100).optional(), newPassword: passwordSchema });
export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  email: z.union([z.literal(""), z.string().email("Enter a valid email")]).optional(),
  role: z.enum(["seeker", "owner", "both"]),
});

const bhk = z.enum(["1RK", "1BHK", "2BHK", "3BHK", "4BHK", "4+BHK"]);
const furnishing = z.enum(["furnished", "semi_furnished", "unfurnished"]);

const step1Base = z.object({
    propertyType: z.enum(["apartment", "independent_house", "builder_floor", "villa", "pg"], { message: "Select a property type" }),
    bhkType: bhk,
    builtUpArea: z.number({ message: "Enter built-up area" }).min(100, "Minimum 100 sq ft").max(50000, "Maximum 50,000 sq ft"),
    floorNumber: z.number({ message: "Enter floor" }).int().min(0),
    totalFloors: z.number({ message: "Enter total floors" }).int().min(1),
    propertyAge: z.enum(["new", "1-3", "3-5", "5-10", "10+"], { message: "Select property age" }),
    facing: z.enum(["N", "S", "E", "W", "NE", "NW", "SE", "SW"], { message: "Select facing" }),
    bathrooms: z.number().int().min(1).max(4),
    balconies: z.number().int().min(0).max(3),
});
export const step1Schema = step1Base.refine((d) => d.floorNumber <= d.totalFloors, { message: "Floor can't be higher than total floors", path: ["floorNumber"] });

export const step2Schema = z.object({
  city: z.string().min(1, "Select a city"),
  locality: z.string().min(1, "Select a locality from the suggestions"),
  societyName: z.string().max(200).optional(),
  addressLine: z.string().max(300).optional(),
  pinCode: pinSchema,
  lat: z.number({ message: "Set the map location" }),
  lng: z.number({ message: "Set the map location" }),
});

const step3Base = z.object({
  monthlyRent: z.number({ message: "Enter monthly rent" }).min(1000, "Minimum ₹1,000"),
  maintenance: z.number().min(0),
  maintenanceIncluded: z.boolean(),
  securityDeposit: z.number({ message: "Enter deposit" }).min(0),
  lockInMonths: z.number().int().min(0),
  availableImmediately: z.boolean(),
  availableFrom: z.string().nullable(),
  furnishing,
  furnishingItems: z.record(z.string(), z.number().int().min(0)),
  preferredTenant: z.array(z.enum(["family", "bachelor_male", "bachelor_female", "working_professional", "company"])).min(1, "Select at least one"),
  petsAllowed: z.boolean(),
  nonVegAllowed: z.boolean(),
  parking: z.enum(["none", "bike", "car", "both"]),
  amenities: z.array(z.string()),
  description: z.string().max(500, "Max 500 characters").optional(),
});
export const step3Schema = step3Base.refine((d) => d.availableImmediately || (!!d.availableFrom && d.availableFrom >= new Date().toISOString().slice(0, 10)), {
  message: "Pick a future date or tick Immediately", path: ["availableFrom"],
});

export const step4Schema = z.object({
  photos: z.array(z.object({ url: z.string().min(1), label: z.string().optional() })).min(5, "Add at least 5 photos").max(20, "Maximum 20 photos"),
  videoUrl: z.string().nullable(),
  floorPlanUrl: z.string().nullable(),
});

export const step5Schema = z.object({
  contactPreference: z.enum(["show_phone", "whatsapp_only"]),
  confirmOwner: z.literal(true, { message: "Please confirm" }),
  agreeTerms: z.literal(true, { message: "Please accept the terms" }),
});

export const createPropertySchema = z.object({
  ...step1Base.shape,
  ...step2Schema.shape,
  ...step3Base.shape,
  ...step4Schema.shape,
  contactPreference: z.enum(["show_phone", "whatsapp_only"]),
}).refine((d) => d.floorNumber <= d.totalFloors, { message: "Floor can't be higher than total floors", path: ["floorNumber"] });
export type CreatePropertyInput = z.infer<typeof createPropertySchema>;

export const enquirySchema = z.object({
  propertyId: z.string().min(1),
  message: z.string().max(1000).default(""),
  channel: z.enum(["whatsapp", "call", "visit", "form"]).default("whatsapp"),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  visitTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

export const alertSchema = z.object({
  city: z.string().min(1),
  localities: z.array(z.string()).default([]),
  bhkTypes: z.array(bhk).default([]),
  minBudget: z.number().nullable().default(null),
  maxBudget: z.number().nullable().default(null),
  furnishing: z.array(furnishing).default([]),
  isActive: z.boolean().default(true),
  channels: z.object({ email: z.boolean(), push: z.boolean(), whatsapp: z.boolean() }).default({ email: true, push: true, whatsapp: false }),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  text: z.string().trim().min(10).max(1000),
  pros: z.array(z.string()).default([]),
  cons: z.array(z.string()).default([]),
  livedDuration: z.string().max(20).default(""),
});
