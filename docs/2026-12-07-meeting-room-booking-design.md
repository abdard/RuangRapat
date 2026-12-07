# PRD & Design Doc — RUANGRAPAT (Meeting Room Booking App)

**Project:** `02-fullstack-app`  
**Owner:** `abdard` (`abidardaffa@gmail.com`)  
**Date:** 2026-12-07  
**Status:** Approved

---

## 1. Executive Summary & Problem Statement

Teams sharing office or coworking meeting rooms frequently face double-booked rooms, scattered booking requests in chat groups, and no visibility into which rooms match their meeting needs (capacity, projector, whiteboard).

**RUANGRAPAT** is an end-to-end fullstack web application that lets employees check daily room availability at a glance, book time slots without conflicts, and lets admins manage rooms and oversee all schedules. Built as a recruiter-ready portfolio piece demonstrating real-world relational data modeling, concurrency-safe booking logic, role-based access control (RBAC), and clean UI design featuring a custom geometric **RR** monogram mark.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Provide a visual daily schedule timeline showing all active rooms and available/booked slots.
- Guarantee zero double-bookings even under concurrent requests.
- Enforce clean RBAC (`EMPLOYEE` vs `ADMIN`) across both UI and server endpoints.
- Make live demo evaluation effortless for recruiters (seeded rooms, sample bookings, and one-click demo login for both roles).
- Deploy cleanly to Vercel + Neon PostgreSQL with zero local infrastructure dependencies.

### Non-Goals (Out of Scope for v1)
- Recurring bookings (weekly/monthly repeat rules).
- External calendar sync (Google Calendar / Outlook OAuth).
- Email/WhatsApp push notifications or background cron reminders.
- Multi-tenant organization billing or workspace switching.

### Anti-Goals (Failure Conditions)
- Generic template UI with placeholder lorem ipsum or broken responsive layout.
- Client-side-only conflict checks that allow race-condition double bookings.
- Exposing admin actions or other users' cancellation controls without server-side authorization checks.

---

## 3. Target Users & User Stories

### Personas
1. **Employee (`EMPLOYEE`)**: Needs to find a suitable room quickly and book/cancel their own meetings.
2. **Office Admin (`ADMIN`)**: Maintains the room inventory (capacity, facilities, active status) and can override/cancel any booking when urgent executive meetings arise.
3. **Recruiter (Evaluator)**: Opens the live Vercel URL, wants to test both roles within 30 seconds without filling a long registration form.

### Core User Stories & Acceptance Criteria

**US-1: Authentication & Demo Access**
> As a user, I want to register/login securely (or click a demo account button) so I can access features matching my role.
- Passwords are hashed with `bcryptjs`; sessions use HTTP-only signed JWT cookies (`jose`).
- Login page includes 1-click "Try as Employee" and "Try as Admin" buttons backed by real seeded accounts.
- Unauthenticated visitors attempting protected actions are redirected to `/login`.

**US-2: Browse Daily Room Timeline**
> As an employee, I want to view all active rooms on a selected date and filter by capacity or facilities so I can pick the right room.
- Timeline displays active rooms along the left axis and operational hours (`08:00–18:00`) across the horizontal grid.
- Users can switch dates (`Prev / Today / Next` or date picker) and filter by minimum capacity or facility tags (`Projector`, `Whiteboard`, `TV`, `Video Conf`).
- Existing bookings show title, time range, and organizer name.

**US-3: Book a Meeting Room (Conflict-Free)**
> As an employee, I want to book an available time slot so my team has a reserved room.
- Clicking an available slot or "Book Room" opens a booking modal pre-filled with the selected room/time.
- Validation enforces: `startTime < endTime`, future time only, within operational hours (`08:00–18:00`), duration between 30 minutes and 4 hours, room is active.
- Server verifies overlap inside a PostgreSQL transaction locking the target room row (`SELECT id FROM "Room" WHERE id = $1 FOR UPDATE`) so concurrent requests cannot double-book.
- On conflict, API returns HTTP `409 Conflict` with a clear message showing the overlapping time range.

**US-4: Manage Own Bookings**
> As an employee, I want to view and cancel my upcoming bookings so unused rooms are freed for others.
- `/my-bookings` lists upcoming and past bookings created by the logged-in user.
- Users can cancel their own upcoming `CONFIRMED` bookings (soft-updated to `CANCELLED`, immediately freeing the slot).
- Users cannot cancel another user's booking (server returns `403 Forbidden`).

**US-5: Admin Room & Schedule Management**
> As an admin, I want to add, edit, or deactivate rooms and cancel any conflicting booking so office resources stay accurate.
- `/admin` is accessible only to `ADMIN` role (`403` / redirect for `EMPLOYEE`).
- Admins can create/edit rooms (name, location, capacity, facilities) and toggle `isActive` (inactive rooms are hidden from new bookings while preserving historical records).
- Admins can view all upcoming bookings and cancel any booking with an audit-visible status change.

---

## 4. Technical Approaches Considered

| Approach | Summary | Trade-offs | Decision |
| --- | --- | --- | --- |
| **1. Next.js (App Router, TS) + Prisma + PostgreSQL (Neon)** | Fullstack TypeScript monolith with App Router Route Handlers/Server Actions, Prisma ORM, and Neon PostgreSQL. | Monolithic repo (separate REST API is already covered in `03-backend-api/`). Fast, type-safe, 1-click Vercel deploy, real PostgreSQL concurrency guarantees. | **Selected** |
| **2. React (Vite) + Express + PostgreSQL** | Split `client/` and `server/` apps communicating via REST. | Requires 2 separate hosting targets and overlaps with `03-backend-api/`. | Rejected |
| **3. Laravel (PHP 8.1) + MySQL (Laragon)** | PHP monolith using local Laragon stack. | PHP 8.1 lags behind current Laravel versions; free production hosting is less seamless than Vercel. | Rejected |

---

## 5. Architecture & Data Model

### Tech Stack (Builder Calls)
- **App Framework:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Database:** PostgreSQL (Neon free tier for cloud/production)
- **ORM:** Prisma ORM (`@prisma/client`)
- **Auth:** HTTP-only signed JWT session cookie (`jose` + `bcryptjs`) — zero external auth vendor lock-in
- **Validation:** `zod` (shared validation rules for forms and API routes)
- **Testing:** `vitest` (unit tests for booking rules, overlap logic, and RBAC helpers)

### Database Schema (`prisma/schema.prisma`)
- **`User`**: `id (cuid)`, `name`, `email (unique)`, `passwordHash`, `role (EMPLOYEE | ADMIN)`, `createdAt`
- **`Room`**: `id (cuid)`, `name (unique)`, `location`, `capacity (Int)`, `facilities (String[])`, `isActive (Boolean)`, `createdAt`
- **`Booking`**: `id (cuid)`, `roomId (FK → Room)`, `userId (FK → User)`, `title`, `notes (optional)`, `startTime (DateTime)`, `endTime (DateTime)`, `status (CONFIRMED | CANCELLED)`, `createdAt`
- **Index**: `@@index([roomId, status, startTime, endTime])` on `Booking`

### Concurrency-Safe Overlap Check
Inside `prisma.$transaction`:
1. Lock the room row: `SELECT id, "isActive" FROM "Room" WHERE id = $1 FOR UPDATE`.
2. Reject if room does not exist or `isActive === false`.
3. Query existing `CONFIRMED` bookings for `roomId` where `startTime < newEndTime AND endTime > newStartTime`.
4. If any row exists, abort and return `409 Conflict`.
5. Otherwise insert the new `Booking` and commit.

### Route & API Surface
- **Pages:**
  - `/` — Daily room schedule timeline + filter + quick booking modal
  - `/my-bookings` — Current user's upcoming & past bookings
  - `/admin` — Admin dashboard (room CRUD + all bookings overview)
  - `/login` & `/register` — Auth pages with 1-click demo login buttons
- **API Routes (`/api/...`):**
  - `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
  - `GET /api/rooms`, `POST /api/rooms` (Admin), `PATCH /api/rooms/[id]` (Admin)
  - `GET /api/bookings?date=YYYY-MM-DD`, `POST /api/bookings`, `PATCH /api/bookings/[id]/cancel`

---

## 6. End-to-End Build Workflow & Commit Strategy

Each phase ends with a clean Conventional Commit under `abdard` (`abidardaffa@gmail.com`):

1. **Phase 1 — Spec & Plan (`docs:`)**
   - Approve this PRD & Design Doc and generate the step-by-step implementation plan.
2. **Phase 2 — Project Scaffold & Database (`feat:`)**
   - Scaffold Next.js + Tailwind + TypeScript in `02-fullstack-app/`.
   - Configure Prisma schema, initial PostgreSQL migration, and seed script (4–5 realistic rooms, 2 demo accounts, sample bookings).
3. **Phase 3 — Auth & RBAC (`feat:`)**
   - Implement password hashing, HTTP-only JWT cookies, auth API routes, route protection middleware, and Login/Register UI with 1-click demo buttons.
4. **Phase 4 — Booking Engine & Unit Tests (`feat:` + `test:`)**
   - Implement Zod validation, business-hours rules, row-locked PostgreSQL booking transaction, Room CRUD API, and Vitest unit tests covering edge cases (exact boundary adjacency `10:00–11:00` + `11:00–12:00` allowed, partial overlap rejected, unauthorized cancel rejected).
5. **Phase 5 — Intentional UI (`feat:`)**
   - Design and build the **RUANGRAPAT** visual identity (including a clean geometric **RR** SVG monogram logo & favicon), Daily Timeline Grid, Booking Modal, My Bookings page, and Admin Panel following `frontend-design` (clean architectural/workplace aesthetic, clear visual hierarchy, responsive on desktop & mobile).
6. **Phase 6 — Verification, Docs & Deploy (`docs:` + `chore:`)**
   - Run `vitest`, `eslint`, and `next build` (`verification-before-completion`).
   - Write recruiter-friendly `README.md` (`humanizer`) with live demo link, demo credentials, architecture overview, and local setup steps.
   - Push to GitHub `abdard` and deploy live to Vercel + Neon PostgreSQL.

---

## 7. Success Metrics & Definition of Done
- Zero TypeScript errors, passing `eslint`, passing `vitest` unit tests, and passing `next build`.
- Concurrent booking test confirms no double-bookings occur.
- Live Vercel URL connects to Neon PostgreSQL and lets a recruiter test Employee & Admin flows end-to-end in under 1 minute.
