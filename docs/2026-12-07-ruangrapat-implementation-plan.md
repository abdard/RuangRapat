# RUANGRAPAT Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **RUANGRAPAT**, a recruiter-ready fullstack meeting room booking web application with Next.js (App Router, TypeScript), Prisma ORM, PostgreSQL (Neon), JWT session auth with RBAC, concurrency-safe double-booking prevention, custom `RR` geometric SVG monogram branding, and unit tests.

**Architecture:** Single Next.js 15 App Router project in `02-fullstack-app/` with Prisma ORM connected to PostgreSQL. Pure domain logic (time-slot validation, overlap checks, RBAC rules) lives in `src/lib/` so Vitest can test it without a live database, while Route Handlers in `src/app/api/` wrap Prisma `$transaction` + row-level room locking (`SELECT ... FOR UPDATE`).

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Prisma ORM, PostgreSQL (Neon), `jose` (JWT), `bcryptjs`, `zod`, `vitest`.

**Spec:** `02-fullstack-app/docs/2026-12-07-meeting-room-booking-design.md`

## Global Constraints

- App name: `RUANGRAPAT` with a geometric `RR` SVG monogram mark and matching favicon.
- Operational hours: `08:00–18:00` local office time (`Asia/Jakarta`, UTC+7).
- Booking duration: minimum `30` minutes, maximum `240` minutes (4 hours), future start time only.
- Roles: `EMPLOYEE` and `ADMIN`. Demo accounts: `admin@ruangrapat.demo` and `karyawan@ruangrapat.demo` (password `demo1234`).
- Git commits: Conventional Commits under local identity `abdard <abidardaffa@gmail.com>`. Never commit `.env` or secrets.
- Verification: `pnpm test`, `pnpm lint`, and `pnpm build` must pass before completion.

## Review Focus

1. **Adjacent boundary slots (`10:00–11:00` followed by `11:00–12:00`):** Must be allowed (strict overlap `startA < endB && endA > startB`, not `<=`). Tested in Task 3.
2. **Inactive room booking attempt:** Must be rejected with `400` even if the room has zero bookings. Tested in Task 3 & Task 4.
3. **Cross-user cancellation (`EMPLOYEE` cancelling another user's booking):** Must return `403 Forbidden`; `ADMIN` cancelling any booking must succeed. Tested in Task 3 & Task 4.
4. **Past-date or out-of-hours booking (`07:30–08:30` or `17:30–18:30`):** Must be rejected with `400` and a clear field error. Tested in Task 3.
5. **Cancelled bookings do not block re-booking:** A slot previously `CANCELLED` must be bookable again immediately. Tested in Task 4.

---

## File Structure

- `02-fullstack-app/package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.env.example` — App config and scripts (`dev`, `build`, `lint`, `test`, `db:push`, `db:seed`).
- `02-fullstack-app/prisma/schema.prisma` — `User`, `Room`, `Booking` models + `Role` and `BookingStatus` enums.
- `02-fullstack-app/prisma/seed.ts` — Idempotent seed: 2 demo users (`ADMIN`, `EMPLOYEE`), 5 realistic meeting rooms, sample today/tomorrow bookings.
- `02-fullstack-app/src/lib/db.ts` — Singleton PrismaClient.
- `02-fullstack-app/src/lib/auth.ts` — Password hashing (`bcryptjs`), HTTP-only JWT cookie sign/verify (`jose`), `getSessionUser()`.
- `02-fullstack-app/src/lib/booking-rules.ts` — Pure Zod schemas and domain validators (`validateBookingWindow`, `hasOverlap`, `canCancelBooking`).
- `02-fullstack-app/src/lib/booking-rules.test.ts` — Vitest unit tests covering all Review Focus rules.
- `02-fullstack-app/src/app/api/auth/{register,login,logout,me}/route.ts` — Auth endpoints.
- `02-fullstack-app/src/app/api/rooms/route.ts` & `src/app/api/rooms/[id]/route.ts` — Room list & Admin CRUD.
- `02-fullstack-app/src/app/api/bookings/route.ts` & `src/app/api/bookings/[id]/cancel/route.ts` — Booking list, concurrency-safe creation (`FOR UPDATE`), and cancellation.
- `02-fullstack-app/src/components/LogoRR.tsx` — Geometric `RR` SVG monogram mark + wordmark.
- `02-fullstack-app/src/components/Navbar.tsx` — Top navigation with role-aware links and logout.
- `02-fullstack-app/src/components/ScheduleTimeline.tsx` — Daily room timeline grid (`08:00–18:00`), date navigation, capacity/facility filters, and click-to-book modal.
- `02-fullstack-app/src/components/BookingModal.tsx` — Quick booking form with inline conflict/validation feedback.
- `02-fullstack-app/src/app/page.tsx` — Main timeline page.
- `02-fullstack-app/src/app/login/page.tsx` & `src/app/register/page.tsx` — Auth pages with 1-click Demo Login buttons.
- `02-fullstack-app/src/app/my-bookings/page.tsx` — Logged-in user's bookings with cancel action.
- `02-fullstack-app/src/app/admin/page.tsx` — Admin room management + all-bookings oversight.
- `02-fullstack-app/README.md` — Recruiter-ready documentation (`humanizer`).

---

### Task 1: Project Scaffold, Prisma PostgreSQL Schema & Seed

**Files:**
- Create: `02-fullstack-app/package.json`, `02-fullstack-app/tsconfig.json`, `02-fullstack-app/next.config.ts`, `02-fullstack-app/vitest.config.ts`, `02-fullstack-app/.env.example`
- Create: `02-fullstack-app/prisma/schema.prisma`, `02-fullstack-app/prisma/seed.ts`
- Create: `02-fullstack-app/src/lib/db.ts`
- Remove: `02-fullstack-app/.gitkeep`

**Interfaces:**
- Produces: `prisma` singleton exported from `src/lib/db.ts`; Prisma models `User`, `Room`, `Booking` and enums `Role`, `BookingStatus`.

- [ ] **Step 1:** Initialize Next.js 15 + TypeScript + Tailwind CSS project inside `02-fullstack-app/` and install dependencies (`prisma`, `@prisma/client`, `jose`, `bcryptjs`, `@types/bcryptjs`, `zod`, `lucide-react`, `vitest`, `tsx`) using `pnpm` (outside sandbox per Windows pnpm rule).
- [ ] **Step 2:** Create `02-fullstack-app/.env.example` with `DATABASE_URL` and `JWT_SECRET` placeholders, and `02-fullstack-app/vitest.config.ts`.
- [ ] **Step 3:** Write `02-fullstack-app/prisma/schema.prisma` with `postgresql` datasource, `Role` (`EMPLOYEE`, `ADMIN`), `BookingStatus` (`CONFIRMED`, `CANCELLED`), `User`, `Room`, `Booking`, and composite index `@@index([roomId, status, startTime, endTime])`.
- [ ] **Step 4:** Write `02-fullstack-app/src/lib/db.ts` (standard globalThis PrismaClient singleton) and `02-fullstack-app/prisma/seed.ts` (idempotent upsert of `admin@ruangrapat.demo`, `karyawan@ruangrapat.demo`, 5 rooms: Merapi, Bromo, Rinjani, Semeru, Kerinci, plus sample bookings for today).
- [ ] **Step 5:** Run `pnpm exec prisma validate` and `pnpm exec prisma generate`. Expected: valid schema and generated client with exit code `0`.
- [ ] **Step 6:** Commit: `feat(fullstack): scaffold RUANGRAPAT Next.js app and PostgreSQL Prisma schema`.

---

### Task 2: Authentication & RBAC Session Layer

**Files:**
- Create: `02-fullstack-app/src/lib/auth.ts`
- Create: `02-fullstack-app/src/lib/auth.test.ts`
- Create: `02-fullstack-app/src/app/api/auth/register/route.ts`
- Create: `02-fullstack-app/src/app/api/auth/login/route.ts`
- Create: `02-fullstack-app/src/app/api/auth/logout/route.ts`
- Create: `02-fullstack-app/src/app/api/auth/me/route.ts`

**Interfaces:**
- Consumes: `prisma` from `src/lib/db.ts`
- Produces: `SessionUser` (`{ id: string; name: string; email: string; role: "EMPLOYEE" | "ADMIN" }`), `signSessionToken(user: SessionUser): Promise<string>`, `verifySessionToken(token: string): Promise<SessionUser | null>`, `getSessionUser(): Promise<SessionUser | null>`, `hashPassword(plain: string): Promise<string>`, `verifyPassword(plain: string, hash: string): Promise<boolean>`.

- [ ] **Step 1:** Write failing Vitest tests in `src/lib/auth.test.ts` asserting `signSessionToken` + `verifySessionToken` round-trip returns the exact `SessionUser`, tampered tokens return `null`, and `hashPassword`/`verifyPassword` verify matching vs non-matching passwords.
- [ ] **Step 2:** Run `pnpm test src/lib/auth.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `src/lib/auth.ts` using `jose` (`HS256`, 7-day expiry, cookie `rr_session` with `httpOnly`, `sameSite: "lax"`, `secure` in production) and `bcryptjs`.
- [ ] **Step 4:** Run `pnpm test src/lib/auth.test.ts`. Expected: PASS.
- [ ] **Step 5:** Implement `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me` with Zod validation and proper status codes (`201`, `200`, `400`, `401`, `409`).
- [ ] **Step 6:** Commit: `feat(fullstack): add JWT session auth and role-based access control`.

---

### Task 3: Booking Validation Rules & Unit Tests (TDD)

**Files:**
- Create: `02-fullstack-app/src/lib/booking-rules.ts`
- Create: `02-fullstack-app/src/lib/booking-rules.test.ts`

**Interfaces:**
- Consumes: `SessionUser` from `src/lib/auth.ts`
- Produces: `createBookingSchema`, `createRoomSchema`, `updateRoomSchema`, `validateBookingWindow(start: Date, end: Date, now?: Date): { ok: true } | { ok: false; error: string }`, `hasTimeOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean`, `canCancelBooking(actor: SessionUser, bookingOwnerId: string): boolean`.

- [ ] **Step 1:** Write failing unit tests in `src/lib/booking-rules.test.ts` covering:
  - Adjacent slots (`10:00–11:00` and `11:00–12:00`) → `hasTimeOverlap` returns `false`.
  - Partial/contained overlaps (`10:00–11:00` and `10:30–11:30`) → `hasTimeOverlap` returns `true`.
  - Out-of-hours (`07:30–08:30`, `17:30–18:30` WIB) → `validateBookingWindow` returns `{ ok: false }`.
  - Duration `< 30` min or `> 240` min, `end <= start`, or `start < now` → `{ ok: false }`.
  - Valid slot (`09:00–10:30` WIB in future) → `{ ok: true }`.
  - `canCancelBooking`: owner `EMPLOYEE` → `true`; other `EMPLOYEE` → `false`; `ADMIN` → `true`.
- [ ] **Step 2:** Run `pnpm test src/lib/booking-rules.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `src/lib/booking-rules.ts` cleanly using `Asia/Jakarta` offset (`UTC+7`) arithmetic and `zod`.
- [ ] **Step 4:** Run `pnpm test`. Expected: all tests PASS.
- [ ] **Step 5:** Commit: `feat(fullstack): add booking window, overlap, and RBAC rules with unit tests`.

---

### Task 4: Room CRUD & Concurrency-Safe Booking APIs

**Files:**
- Create: `02-fullstack-app/src/app/api/rooms/route.ts`
- Create: `02-fullstack-app/src/app/api/rooms/[id]/route.ts`
- Create: `02-fullstack-app/src/app/api/bookings/route.ts`
- Create: `02-fullstack-app/src/app/api/bookings/[id]/cancel/route.ts`

**Interfaces:**
- Consumes: `prisma`, `getSessionUser`, `validateBookingWindow`, `canCancelBooking`, `createRoomSchema`, `updateRoomSchema`, `createBookingSchema`.
- Produces: REST JSON endpoints for rooms and bookings with standard `{ data }` / `{ error }` responses.

- [ ] **Step 1:** Implement `GET /api/rooms` (returns active rooms, or all rooms when `?includeInactive=true` and user is `ADMIN`), `POST /api/rooms` (Admin only), and `PATCH /api/rooms/[id]` (Admin only, update details or toggle `isActive`).
- [ ] **Step 2:** Implement `GET /api/bookings` (supports `?date=YYYY-MM-DD` for daily timeline and `?mine=true` for current user's bookings, returning joined `room` and `user.name`).
- [ ] **Step 3:** Implement `POST /api/bookings`:
  - Require authenticated session (`401`).
  - Parse body with `createBookingSchema` and call `validateBookingWindow` (`400`).
  - Run `prisma.$transaction`: execute `$queryRaw` `SELECT id, "isActive" FROM "Room" WHERE id = ${roomId} FOR UPDATE`; reject inactive/missing room (`400`/`404`); query `CONFIRMED` bookings where `startTime < endTimeInput AND endTime > startTimeInput`; if conflict return `409 Conflict` with conflicting range; else `prisma.booking.create`.
- [ ] **Step 4:** Implement `PATCH /api/bookings/[id]/cancel`: require auth, verify `canCancelBooking` (`403` if unauthorized), update status to `CANCELLED`.
- [ ] **Step 5:** Run `pnpm test` and `pnpm exec tsc --noEmit`. Expected: exit code `0`.
- [ ] **Step 6:** Commit: `feat(fullstack): implement room management and concurrency-safe booking APIs`.

---

### Task 5: RUANGRAPAT Brand Identity (`RR` Logo) & Intentional UI

**Files:**
- Create: `02-fullstack-app/src/components/LogoRR.tsx`
- Create: `02-fullstack-app/src/app/icon.svg`
- Create: `02-fullstack-app/src/components/Navbar.tsx`
- Create: `02-fullstack-app/src/components/BookingModal.tsx`
- Create: `02-fullstack-app/src/components/ScheduleTimeline.tsx`
- Modify: `02-fullstack-app/src/app/layout.tsx`, `02-fullstack-app/src/app/globals.css`
- Create: `02-fullstack-app/src/app/page.tsx`, `02-fullstack-app/src/app/login/page.tsx`, `02-fullstack-app/src/app/register/page.tsx`, `02-fullstack-app/src/app/my-bookings/page.tsx`, `02-fullstack-app/src/app/admin/page.tsx`

**Interfaces:**
- Consumes: All `/api/auth/*`, `/api/rooms/*`, `/api/bookings/*` endpoints and `getSessionUser()`.

- [ ] **Step 1:** Read `frontend-design` skill guidelines before styling. Design crisp architectural-minimal workplace theme (high-contrast neutral slate/ink palette with sharp cobalt/emerald status accents, clean sans + tabular mono timestamps) and build geometric `RR` monogram in `LogoRR.tsx` and `src/app/icon.svg`.
- [ ] **Step 2:** Build `Navbar.tsx` and auth pages (`/login` with 1-click **Demo Admin** & **Demo Karyawan** buttons, `/register`).
- [ ] **Step 3:** Build `ScheduleTimeline.tsx` + `BookingModal.tsx` on `/` (date switcher, capacity & facility filters, `08:00–18:00` interactive timeline grid, click available slot to open pre-filled modal, clear conflict error display).
- [ ] **Step 4:** Build `/my-bookings` (upcoming & past tabs, cancel button with confirmation) and `/admin` (add/edit/toggle room active status + view/cancel any booking).
- [ ] **Step 5:** Commit: `feat(fullstack): build RUANGRAPAT UI with RR monogram, timeline, and admin panel`.

---

### Task 6: Verification, Humanized README & Deployment Readiness

**Files:**
- Create: `02-fullstack-app/README.md`

- [ ] **Step 1:** Run `pnpm test`, `pnpm lint`, and `pnpm build` (per `verification-before-completion`). Fix any issues until all three exit `0`.
- [ ] **Step 2:** Write `02-fullstack-app/README.md` following `humanizer` (natural tone, overview, architecture & concurrency explanation, demo accounts, local & Vercel+Neon setup instructions).
- [ ] **Step 3:** Commit: `docs(fullstack): add RUANGRAPAT README and deployment guide`.
