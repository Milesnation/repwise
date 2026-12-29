# Repwise

Repwise is a full-stack personal training and 1-on-1 fitness coaching platform built with **Next.js 16**, **Neon**, **Stripe**, **Stream**, and **Sentry**. Trainers publish structured video workout programs and offer private 60-minute video coaching sessions; clients enroll, track lesson completion, message coaches in real time, and join live 1-on-1 video calls.

---

## Key Features

- **Workout Program Marketplace & Video Player** — Browse and filter published programs by discipline (`Strength`, `Mobility`, `Conditioning`, `HIIT`), watch free preview lessons, unlock full playlists via Stripe Checkout, and track per-lesson progress in Postgres.
- **1-on-1 Coaching Bookings** — View live trainer availability slots, pay via Stripe Checkout with double-booking protection and automatic idempotent refunds on slot conflicts, and join private 1-on-1 HD video rooms powered by **Stream Video**.
- **Real-Time Coach Messaging** — Direct 1-on-1 messaging, emoji reactions, threaded replies, typing indicators, and file attachments powered by **Stream Chat**.
- **Trainer Studio (`/dashboard/trainer`)** — Live **Neon Realtime** earnings, 6-month revenue chart, upcoming 1-on-1 sessions, enrolled athlete progress, and a full Program & Lesson Editor with direct media uploads.
- **Platform Admin Console (`/dashboard/admin`)** — Real-time platform-wide visibility across all users, programs, 1-on-1 bookings, and Stripe payment ledgers, with inline role management, program moderation, and booking status controls.
- **Authentication & Onboarding** — Email/password and OAuth sign-in via **Neon Auth (Managed Better Auth)** with role-based onboarding (`client`, `trainer`, `admin`) and permanent profile photo uploads via **Neon Object Storage**.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack, Cache Components), React 19, TypeScript |
| Styling & Motion | Tailwind CSS v4, GSAP, Lenis, Three.js, Lucide Icons |
| Database & ORM | Neon Postgres (Lakebase), Drizzle ORM |
| Auth & Realtime | Neon Auth (`@neon/auth`), Neon Realtime (`@neon/realtime`) |
| Media & Storage | Neon Object Storage (`files-sdk/neon`), ImageKit CDN (optional) |
| Payments | Stripe Checkout & Webhooks (idempotent fulfillment + auto-refund) |
| Chat & Video | Stream Chat (`stream-chat`), Stream Video (`@stream-io/video-react-sdk`) |
| Functions & AI | Neon Functions (Hono), Neon AI Gateway (`@neon/ai-sdk-provider`) |
| Observability | Sentry (`@sentry/nextjs`) |

---

## Getting Started

### 1. Prerequisites

- Node.js 20+
- A [Neon](https://neon.com) project (Postgres, Auth, Realtime, Object Storage)
- [Stripe](https://stripe.com) test API keys and webhook secret
- [Stream](https://getstream.io) API key and secret (Chat + Video)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

If you use the Neon CLI (`neon.ts` is included in this repository), you can provision and pull Neon service variables directly:

```bash
npx neon@latest deploy
npx neon@latest env pull --file .env
```

### 4. Push Database Schema

```bash
npm run db:push
```

Optionally seed starter trainers and programs:

```bash
npm run db:seed
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

For local Stripe webhook testing, forward events to `/api/stripe/webhook`:

```bash
stripe listen --events checkout.session.completed --forward-to http://localhost:3000/api/stripe/webhook
```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Create optimized production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint across the repository |
| `npm run db:push` | Push Drizzle schema directly to Postgres |
| `npm run db:generate` | Generate Drizzle SQL migrations |
| `npm run db:migrate` | Run Drizzle migrations |
| `npm run db:seed` | Seed starter trainers, programs, and lessons |

---

## Project Structure

```text
app/
  api/                # Auth, Stripe Checkout/Webhook, Stream, Storage, Realtime, Admin APIs
  auth/               # Sign-in, sign-up, forgot/reset password
  calls/[bookingId]/  # 1-on-1 Stream Video room
  checkout/           # Stripe success fulfillment & cancel pages
  dashboard/          # Role router, Client, Trainer Studio, and Admin dashboards
  messages/           # Stream Chat workspace
  onboarding/         # Profile setup & avatar upload
  programs/           # Program catalog & lesson player
  trainers/           # Trainer directory & 1-on-1 booking pages
components/           # UI, auth, home, marketplace, bookings, stream, trainer & admin components
functions/            # Neon serverless function(s)
lib/                  # DB schema, Auth, Realtime queries, Storage, Stripe, Stream, ImageKit helpers
neon.ts               # Neon infrastructure-as-code configuration
proxy.ts              # Route protection middleware
```
