/**
 * Seeds Postgres with the same demo data the in-memory store uses.
 *   DATABASE_URL=... npx prisma migrate dev && npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import { seedLocalities, seedProperties, seedUsers } from "../lib/data/seed";

const prisma = new PrismaClient();

async function main() {
  const users = seedUsers();
  const idMap = new Map<string, string>();
  for (const u of users) {
    const row = await prisma.user.upsert({
      where: { phone: u.phone },
      update: {},
      create: { phone: u.phone, name: u.name, email: u.email, role: u.role, phoneVerified: true, subscriptionPlan: u.subscriptionPlan },
    });
    idMap.set(u.id, row.id);
  }

  for (const l of seedLocalities()) {
    await prisma.$executeRaw`
      INSERT INTO localities (city, name, slug, location, description, safety_score, commute_data, amenity_data,
        avg_rent_1bhk, avg_rent_2bhk, avg_rent_3bhk, cover_image_url)
      VALUES (${l.city}, ${l.name}, ${l.slug}, ST_SetSRID(ST_MakePoint(${l.lng}, ${l.lat}), 4326)::geography,
        ${l.description}, ${l.safetyScore}, ${JSON.stringify(l.commute)}::jsonb, ${JSON.stringify(l.amenityCounts)}::jsonb,
        ${l.avgRent1bhk}, ${l.avgRent2bhk}, ${l.avgRent3bhk}, ${l.coverImage})
      ON CONFLICT (city, slug) DO NOTHING`;
  }

  for (const p of seedProperties(users.filter((u) => u.role === "owner"))) {
    await prisma.$executeRaw`
      INSERT INTO properties (owner_id, slug, status, property_type, bhk_type, built_up_area, floor_number, total_floors,
        property_age, facing, bathrooms, balconies, city, locality, society_name, address_line, pin_code, location,
        monthly_rent, maintenance, maintenance_included, security_deposit, lock_in_months, available_from,
        available_immediately, furnishing, furnishing_items, preferred_tenant, pets_allowed, non_veg_allowed,
        smoking_allowed, photo_urls, amenities, description, is_verified, is_boosted, created_at)
      VALUES (${idMap.get(p.ownerId)}::uuid, ${`${p.slug}-${p.id}`}, ${p.status}, ${p.propertyType}, ${p.bhkType},
        ${p.builtUpArea}, ${p.floorNumber}, ${p.totalFloors}, ${p.propertyAge}, ${p.facing}, ${p.bathrooms}, ${p.balconies},
        ${p.city}, ${p.locality}, ${p.societyName}, ${p.addressLine}, ${p.pinCode},
        ST_SetSRID(ST_MakePoint(${p.lng}, ${p.lat}), 4326)::geography, ${p.monthlyRent}, ${p.maintenance},
        ${p.maintenanceIncluded}, ${p.securityDeposit}, ${p.lockInMonths}, ${p.availableFrom}::date,
        ${p.availableImmediately}, ${p.furnishing}, ${JSON.stringify(p.furnishingItems)}::jsonb, ${p.preferredTenant},
        ${p.petsAllowed}, ${p.nonVegAllowed}, ${p.smokingAllowed}, ${p.photos.map((x) => x.url)}, ${p.amenities},
        ${p.description}, ${p.isVerified}, ${p.isBoosted}, ${p.createdAt}::timestamp)
      ON CONFLICT (slug) DO NOTHING`;
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
