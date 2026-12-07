import "server-only";
/**
 * Prisma client for the PostgreSQL + PostGIS deployment. Not used by the
 * in-memory demo store; import it from a Prisma-backed implementation of
 * lib/db.ts once DATABASE_URL is configured.
 */
import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { __prisma?: PrismaClient };
export const prisma = g.__prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.__prisma = prisma;

/** PostGIS radius search — Prisma has no geography type, so use raw SQL. */
export function propertiesWithinKm(lat: number, lng: number, km: number) {
  return prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM properties
    WHERE status = 'active'
      AND ST_DWithin(location, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, ${km * 1000})`;
}
