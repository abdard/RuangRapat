# RUANGRAPAT

RUANGRAPAT is a fullstack meeting room booking web application built with Next.js (App Router), TypeScript, Prisma, and PostgreSQL. It helps office teams check daily room availability, reserve time slots without double bookings, and manage room inventory by role.

## What it does

Employees open the daily schedule board (08:00 to 18:00 WIB), filter rooms by capacity or facilities, and click an open hour slot to reserve a room. Each user can view and cancel their own upcoming reservations from the My Bookings page.

Office admins get an additional Admin Panel to add rooms, activate or deactivate rooms without deleting past booking history, and cancel any reservation when urgent schedule changes happen.

## How double bookings are prevented

Two requests for the same room and time window can arrive at the exact same second. Client-side checks alone cannot stop that race condition, so `POST /api/bookings` handles it in two layers:

1. Input and business-rule validation with Zod and `validateBookingWindow` (future time only, 08:00 to 18:00 WIB operational window, 30 minutes to 4 hours duration, same-day WIB range).
2. A PostgreSQL transaction (`prisma.$transaction`) that locks the target room row with `SELECT id, "isActive" FROM "Room" WHERE id = $1 FOR UPDATE` before checking for overlapping `CONFIRMED` bookings (`startTime < newEnd && endTime > newStart`). Concurrent requests for the same room wait their turn, while bookings for other rooms proceed without blocking.

Adjacent slots (such as 10:00 to 11:00 followed by 11:00 to 12:00) are allowed. Cancelled reservations free their slot immediately.

## Tech stack

- Framework: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- Database and ORM: PostgreSQL (Neon) and Prisma ORM
- Authentication: HTTP-only signed JWT session cookies (`jose`) and `bcryptjs` password hashing
- Validation and testing: Zod and Vitest

## Demo accounts

After running the seed script, two accounts are ready for testing (also available via one-click buttons on `/login`):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@ruangrapat.demo` | `demo1234` |
| Employee | `karyawan@ruangrapat.demo` | `demo1234` |

## Local setup

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy `.env.example` to `.env` and fill in your PostgreSQL connection string (`DATABASE_URL`) and a random `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
3. Push the schema and seed demo data:
   ```bash
   pnpm db:push
   pnpm db:seed
   ```
4. Start the development server:
   ```bash
   pnpm dev
   ```

## Running checks

```bash
pnpm test
pnpm lint
pnpm build
```

## Deploying to Vercel with Neon

1. Push this repository to GitHub.
2. Import the project in Vercel and set the Root Directory to `02-fullstack-app`.
3. Add a Neon Postgres database from the Vercel Storage tab (or paste your Neon `DATABASE_URL` manually) and set `JWT_SECRET` in Environment Variables.
4. Deploy. After the first deploy, run `pnpm db:push` and `pnpm db:seed` against the Neon database URL once to populate the initial rooms and demo accounts.
