# FlatFinder

A zero-brokerage rental marketplace. Owners list flats for free and tenants contact them directly. It is built with Next.js 15 (App Router), React 19, TypeScript and Tailwind CSS.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

No database or API keys are needed. The app runs on a seeded in-memory store with about 355 listings across 6 cities and 48 localities.

For a production build:

```bash
npm run build
FLATFINDER_DEMO=1 npm start   # demo mode: dev JWT secret allowed, demo accounts enabled
```

### Demo accounts (local dev or `FLATFINDER_DEMO=1`; password `demo1234`)

| Role   | Phone      | Notes                                                       |
| ------ | ---------- | ----------------------------------------------------------- |
| Owner  | 9876543210 | Ramesh Kumar: Premium plan, 6 listings, received enquiries  |
| Seeker | 9123456789 | Priya Sharma: shortlists, sent enquiries, search alerts     |
| Admin  | 9000000000 | Access to `/admin` (demo mode only; in production use `ADMIN_PHONES`) |

Anyone can create an account with **Sign up**, using a 10-digit mobile number and a password.

## What's included

- **Home**: hero search with city, locality, and BHK; quick filter chips; popular localities; property types; recent listings; how it works; testimonials.
- **Search** (`/flats-for-rent/[city]/[locality]`):
  - Filters on desktop, a bottom sheet on mobile.
  - All filters are synced to the URL with a 300 ms debounce.
  - List, grid, and map views. The map uses Leaflet with clustering and draw-to-search.
  - Sort options; pagination on desktop, infinite scroll on mobile.
- **Property detail** (`/property/[slug]-[id]`):
  - Gallery with a lightbox, quick facts, and a rent breakdown.
  - Amenities, a furnishing checklist, and nearby places on a map.
  - Owner contact gated by login, WhatsApp deep links, scheduled visits, and similar listings.
  - Apartment JSON-LD.
- **Post property** (`/post-property?step=1..5`):
  - Five validated steps with a draft autosaved to localStorage.
  - Map pin, image upload with WebP compression, and drag-to-reorder photos.
  - Preview, then publish with confetti.
  - Plan limits on listings and photos are enforced on the server.
- **Dashboards**:
  - Owner: listings, enquiries, analytics charts, boost, and edit.
  - Seeker: shortlist, a compare table, enquiries, alerts, and preferences.
- **Auth**: mobile number + password, with **Log in** and **Sign up** tabs. Passwords are stored as scrypt hashes, and login attempts are rate limited. The session is a JWT in an httpOnly cookie. Protected actions resume after login. Admins can reset a user's password from **Admin → Users**.
- **Locality guide**, **PG / hostel**, **Flatmates**, **Pricing** (owner and seeker plans, Razorpay checkout), **Blog**, and static pages.
- **Admin** (`/admin`): stats and charts, listing moderation queue, users, localities, subscriptions, reports, notifications, and SEO.
- **SEO**:
  - Per-page metadata with canonical URLs.
  - Programmatic landing pages such as `/2bhk-flats-for-rent-in-koramangala-bangalore`, served with ISR.
  - `sitemap.xml`, `robots.txt`, and FAQ and WebSite JSON-LD.
  - Real 404 and 308 status codes. Validation happens in segment layouts, outside the loading boundaries.

## Deploying to Vercel

Vercel runs the app as many short-lived server instances, so the site needs shared storage. Without it, logins, new listings and uploads get lost. Setup takes about 10 minutes, all in the Vercel dashboard (**your project → Settings / Storage**).

1. **Storage → Create Database → Upstash for Redis** (the free plan is fine), then connect it to this project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
2. **Storage → Create → Blob**, then connect it to this project. This adds `BLOB_READ_WRITE_TOKEN`, used for photo and video uploads.
3. **Settings → Environment Variables**, add:
   - `JWT_SECRET`: a long random string, e.g. the output of `openssl rand -base64 32`.
   - `ADMIN_PHONES`: your mobile number, e.g. `9812345678`. You get `/admin` when you log in with it.
4. **Deployments → ⋯ → Redeploy** so the new variables take effect.
5. Open `https://<your-domain>/api/health`. Every check should be filled in and `"ready": true`.

Preview URLs (`…-<hash>-<team>.vercel.app`) are protected by Vercel Authentication by default, so only your team can open them. Share the production domain (**Settings → Domains**) instead, or turn off **Settings → Deployment Protection**.

### How shared storage works

The sample data is generated identically in every instance. Every change users make is written as a snapshot of the changed entry to a Redis list (`ff:log`). Before reading, each instance replays the entries it hasn't seen; after writing, it pushes its own. API routes do this through `withDb()` in `lib/api.ts`, and pages call `syncDb()`. View counts use a separate Redis hash. Rate-limit counters (login attempts) are also kept in Redis.

## Architecture

```
app/                  routes (pages + app/api/* route handlers)
components/           UI, grouped by feature (search, property, forms, dashboard, ...)
lib/
  db.ts               data-access layer (repositories), in-memory store seeded from lib/data/seed.ts
  search.ts           shared search parsing / filtering / sorting (server + client)
  auth.ts, api.ts     JWT sessions, route helpers (requireUser / requireAdmin)
  validations.ts      zod schemas shared by the form and the API
  notifications.ts, whatsapp.ts, razorpay.ts, storage.ts, redis.ts   integration adapters
prisma/schema.prisma  PostgreSQL + PostGIS schema matching the spec
store/                zustand stores (auth, shortlist/compare, search prefs)
```

All pages and API routes go through the repository functions in `lib/db.ts`.

### Moving to PostgreSQL

1. Set `DATABASE_URL`, then run `npm run db:migrate` and `npm run db:seed`.
2. Re-implement the repository functions in `lib/db.ts` using `lib/prisma.ts`. Their signatures stay the same, so no page or route needs to change. The radius search maps to `ST_DWithin` on the `location` geography columns.

### Integrations and their fallbacks

| Service          | Env var(s)                              | Behaviour when unset                         |
| ---------------- | --------------------------------------- | -------------------------------------------- |
| Payments         | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`| Demo checkout that upgrades instantly        |
| WhatsApp (Gupshup)| `GUPSHUP_API_KEY`                      | Messages logged                              |
| Shared data, rate limits | `KV_REST_API_URL`, `KV_REST_API_TOKEN` (Upstash Redis) | Per-process memory (local dev only) |
| File storage     | `BLOB_READ_WRITE_TOKEN` (Vercel Blob)   | In-memory, served from `/api/upload/file/:id`|
| Maps             | —                                       | Leaflet + OpenStreetMap tiles (no key needed)|

## Accounts and passwords

- Users sign up with name, mobile number and password, and log in with number and password. Phone numbers are not verified by SMS.
- Each number can be registered once. Sample-data accounts have no password; the first person to sign up with such a number claims it.
- The numbers in `ADMIN_PHONES` get the admin role. **Sign up with your admin number right after deploying**, before anyone else can.
- Forgotten password: the user contacts you, and you click **Reset password** in **Admin → Users**. That shows a temporary password to pass on to them.
- Logged-in users can change their password with `PUT /api/auth/password`.

## Scripts

`dev`, `build`, `start`, `lint`, `typecheck`, `db:generate`, `db:migrate`, `db:seed`.
