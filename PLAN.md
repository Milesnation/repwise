# Repwise — Implementation Plan

> **Goal**: Build **Repwise**, a full-stack personal training and coaching platform in Next.js designed specifically for a **2-hour YouTube course tutorial**. Prioritize a premium **Dark Athletic Editorial** UI and clean, production-shaped integrations (**Neon**, **Stripe**, **Stream**, **ImageKit**, **Sentry**, **Vercel**) while keeping scope tightly focused on core value.

---

## 1. Product Specification & Scope

### Users & Roles
- **Visitor (signed out)**: Explores the public Discovery Home (`/`), trainer profiles (`/trainers/[id]`), and workout program previews (`/programs/[slug]` with locked lesson list + optional free preview lesson).
- **Client**: Purchases workout programs, watches adaptive ImageKit video lessons, tracks completion progress, messages any trainer via Stream Chat (reactions, replies, threads), books & pays for 60-minute 1-on-1 coaching sessions, and joins in-app 1-on-1 Stream Video calls.
- **Trainer**: Manages trainer profile & 1-on-1 session rate, creates/publishes workout programs, uploads cover images & lesson videos directly to ImageKit, monitors live earnings/enrollments/clients/bookings via Neon Realtime, chats with clients, and joins 1-on-1 video calls.

### In Scope (v1)
- Public Discovery Home (`/`) with live-updating featured trainers & workout programs (Neon Realtime) + search/category filtering.
- Authentication via **Neon Auth** (Managed Better Auth: Email/Password + Google OAuth) + uniform 1-step `/onboarding` role & profile setup.
- **Seeded demo marketplace** (3–4 realistic trainers, workout programs, and ordered sample lessons with ImageKit-backed media) so viewers immediately see a populated app.
- Program player (`/programs/[slug]`) with ImageKit adaptive video playback, flat ordered lesson list, and completion checkboxes + progress bar.
- **Stripe Checkout** one-time payments for both **workout programs** and **60-minute 1-on-1 coaching bookings**, backed by a shared idempotent fulfillment helper triggered by both `/api/stripe/webhook` and `/checkout/success`.
- **Stream Chat** (`/messages`) with reactions, replies, and threads; any signed-in client can message any trainer, and post-purchase/booking flows auto-create and link to the trainer DM channel.
- **Stream Video** (`/calls/[bookingId]`) dedicated in-app 1-on-1 video call room joinable anytime once booked (linked from Client/Trainer bookings and chat header).
- **Trainer Dashboard** (`/dashboard/trainer`) with live Neon Realtime metrics (earnings, enrollments, bookings, client roster) and Program + Lesson CRUD with direct browser-to-ImageKit uploads.
- **Client Dashboard** (`/dashboard/client`) showing enrolled programs (with progress) and confirmed 1-on-1 bookings.
- **Sentry** full Next.js observability (client/server/edge error capture, tracing, Session Replay, authenticated user/role context, breadcrumbs) + **Sentry Seer / MCP** automated debugging workflow.
- **UI**: `shadcn/ui` + Lucide icons + Tailwind CSS v4 in a **Dark Athletic Editorial** theme.

### Explicitly Out of Scope (v1)
- Stripe Connect marketplace split payouts (use single-merchant Stripe Checkout + DB-tracked trainer earnings).
- Nested program modules/weeks or interactive sets/reps/weights workout logging.
- Reviews/ratings, comments, admin moderation panel, recurring subscriptions/coupons, transactional emails, and Google Calendar sync / custom weekly availability builders.

### Recorded Assumptions
1. **Out-of-scope cuts**: Reviews/ratings, admin panel, subscriptions/coupons, emails, and calendar sync remain excluded unless explicitly added later.
2. **Currency & earnings**: All amounts stored in integer cents (`USD`); trainer dashboard shows 100% gross earnings for simplicity.
3. **Preview lessons**: Lesson #1 (`is_preview = true`) of a program can be watched publicly; remaining lessons require an `enrollments` row (or being the program's trainer).
4. **Booking timezones**: Fixed 60-minute slots (`09:00`, `11:00`, `14:00`, `16:00`, `18:00`) are stored as UTC `timestamptz` and formatted in the user's browser timezone via `Intl.DateTimeFormat`.
5. **Stream User IDs**: Map 1:1 to `profiles.id` (from `neon_auth.user.id`), lazily upserted when `/api/stream/token` is called or when a channel/call is initialized.
6. **Seeded media & private lesson delivery**: Public ImageKit URLs are used only for trainer avatars, program cover images, and free preview lessons (`is_preview = true`). Non-preview lessons are stored as **private ImageKit assets** and delivered via short-lived server-generated signed URLs (or authenticated proxy/token endpoints) only after verifying an `enrollments` row (or program trainer ownership).

### Open Risks & Guardrails
1. **Neon Realtime Region Requirement**: Neon Realtime (beta) is only available in `aws-us-east-2`, `aws-us-east-1`, `aws-eu-central-1`, and `aws-ap-southeast-1`. The Neon project **must** be created in one of these regions.
2. **Next.js `16.5.3` + `cacheComponents: true`**:
   - `next.config.ts` already enables `cacheComponents: true` and `partialPrefetching: true`.
   - **Never** use `export const dynamic = "force-dynamic"` — it conflicts with `cacheComponents`. Instead, read `auth.getSession()`, `cookies()`, or live DB queries inside `<Suspense>` boundaries (using `connection()` where appropriate).
   - Use **`proxy.ts`** (Next.js 16 convention), **not** deprecated `middleware.ts`.
   - Always `await params` and `await searchParams` in pages and Route Handlers.
3. **Drizzle + `@neon/realtime-drizzle` Column Casing**: `@neon/realtime-drizzle` requires each selected JS property key to match its Postgres column name. All Drizzle table definitions in `lib/db/schema.ts` will use `snake_case` keys matching column names.
4. **Neon Realtime Auth Transitions**: When signing in, signing out, or switching accounts, navigate via full page load (`window.location.assign(...)`) so `RealtimeProvider` tears down stale WebSocket subscriptions and cached rows. Renewal Route Handlers must validate `body.userId === session.user.id`.
5. **React `19.3.1` Peer Dependencies**: Verify `stream-chat-react`, `@stream-io/video-react-sdk`, and `@sentry/nextjs` peer compatibility during `npm install` (use current React 19-compatible releases and check build cleanly).
6. **Concurrent Booking Race**: Two clients checking out the same trainer + slot simultaneously are guarded by a Postgres partial unique index on `bookings(trainer_id, scheduled_at) WHERE status != 'cancelled'`. To ensure a paid checkout never leaves a customer without either a booking or a refund, we pair pre-checkout slot checks/holds with an **idempotent Stripe refund and reconciliation path** in `fulfillCheckoutSession()`: if a simultaneous checkout hits unique violation `23505` on insert, the server immediately issues `stripe.refunds.create({ payment_intent }, { idempotencyKey: "refund-booking-conflict-" + stripeSessionId })`, records the payment as `status = 'refunded'` for reconciliation, logs to Sentry, and surfaces a clear "Slot just taken — automatic refund initiated" state on `/checkout/success`.
7. **Trusted Domains & Allowed Origins**: Production and preview Vercel URLs must be added to both **Neon Auth trusted domains** (`neon neon-auth domain add <url>`) and **Neon Realtime `allowedOrigins`** (`neon.ts`).

---

## 2. System Architecture

```mermaid
flowchart LR
    Browser["Browser (Next.js 16 + React 19 + shadcn/ui)"]

    subgraph NextApp["Next.js App Router (Vercel)"]
        RSC["Server Components<br/>(Initial SSR + Suspense)"]
        Proxy["proxy.ts<br/>(Neon Auth Route Guard)"]
        API["Route Handlers (/api/**)<br/>CRUD, Auth, Realtime Seal,<br/>Stripe, Stream, ImageKit"]
    end

    subgraph Neon["Neon (Lakebase Postgres Branch)"]
        PG["Lakebase Postgres<br/>(Drizzle ORM + pg Pool)"]
        Auth["Neon Auth<br/>(Managed Better Auth)"]
        RT["Neon Realtime<br/>(Live SQL WebSocket)"]
    end

    Stripe["Stripe Checkout & Webhooks"]
    Stream["Stream Chat + Stream Video"]
    IK["ImageKit CDN & Uploads"]
    Sentry["Sentry (Errors, Traces, Replay, Seer)"]

    Browser -->|Page Load / SSR| Proxy --> RSC --> PG
    Browser -->|API Mutations & Renewals| API --> PG
    Browser <-->|Same-origin /api/auth| API <--> Auth
    Browser <-->|WebSocket Sealed Queries| RT <--> PG
    Browser -->|Checkout Redirect| Stripe -->|Webhook + Success Verify| API
    Browser <-->|Chat & 1-on-1 Video| Stream
    API -->|Mint JWT & Upsert Users| Stream
    Browser -->|Direct Signed Upload & Adaptive Player| IK
    API -->|Sign Upload Auth Params| IK
    Browser -.->|Client Errors & Replay| Sentry
    NextApp -.->|Server/Edge Errors & Traces| Sentry
```

---

## 3. Tech Stack & Packages

### Already Installed (`package.json`)
- `next@16.5.3`, `react@19.3.1`, `react-dom@19.3.1`, `tailwindcss@4.3.3`, `@tailwindcss/turbopack@4.3.3`, `typescript@^5`, `eslint@^10`

### Packages to Install
```bash
# Database, ORM & Vercel pooling
npm install drizzle-orm pg @vercel/functions server-only zod
npm install -D drizzle-kit @types/pg tsx

# Neon Platform (Config, Auth, Realtime)
npm install @neon/auth @neon/realtime @neon/realtime-drizzle @neon/realtime-react
npm install -D @neon/config

# Payments (Stripe)
npm install stripe

# Messaging & 1-on-1 Video (Stream)
npm install stream-chat stream-chat-react @stream-io/node-sdk @stream-io/video-react-sdk

# Media Uploads & Playback (ImageKit)
npm install @imagekit/next imagekit

# Observability (Sentry)
npm install @sentry/nextjs

# UI & Icons (shadcn/ui + Lucide + charts for Trainer Earnings)
npm install lucide-react clsx tailwind-merge class-variance-authority sonner
```

> **Note on Auth UI**: Instead of pulling in `@better-auth-ui/react` + TanStack Query (which requires extra `better-auth` version pinning), we will build bespoke **Dark Athletic Editorial** Sign-In & Sign-Up forms using `shadcn/ui` directly against `authClient.signIn.email`, `authClient.signUp.email`, and `authClient.signIn.social({ provider: "google" })`. This keeps dependencies minimal and visual polish 100% cohesive.

---

## 4. Environment Variables & Infrastructure Setup

### `neon.ts` (Neon Infrastructure as Code)
```ts
import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: true,
  preview: {
    realtime: {
      allowedOrigins: [
        "http://localhost:3000",
        // Add production Vercel URL before deployment, e.g. "https://repwise.vercel.app"
      ],
    },
  },
});
```

Setup commands:
```bash
neon link                  # Link to Neon project in a Realtime-supported AWS region
neon deploy                # Enables Managed Better Auth + Realtime and pulls env vars
neon neon-auth status      # Verify auth is active
```

### `.env.local` Contract
```env
# --- App ---
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# --- Neon (pulled via `neon deploy` / `neon env pull`) ---
DATABASE_URL="postgresql://...-pooler.../neondb?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://.../neondb?sslmode=require"
NEON_AUTH_BASE_URL="https://..."
NEON_AUTH_COOKIE_SECRET="<openssl rand -base64 32>"
NEON_REALTIME_URL="wss://..."
NEON_REALTIME_SECRET="..."
NEXT_PUBLIC_NEON_REALTIME_URL="$NEON_REALTIME_URL"

# --- Stripe ---
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."

# --- Stream (getStream.io) ---
NEXT_PUBLIC_STREAM_API_KEY="..."
STREAM_API_SECRET="..."

# --- ImageKit ---
NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY="..."
NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT="https://ik.imagekit.io/<your_id>"
IMAGEKIT_PRIVATE_KEY="private_..."

# --- Sentry ---
NEXT_PUBLIC_SENTRY_DSN="https://...@...ingest.sentry.io/..."
SENTRY_ORG="..."
SENTRY_PROJECT="repwise"
SENTRY_AUTH_TOKEN="sntrys_..."
```

---

## 5. Database Schema (Drizzle ORM — `lib/db/schema.ts`)

> **Important**: All tables have primary keys (required by Neon Realtime), **no RLS enabled** (authorization is enforced inside sealed queries), and `snake_case` JS property names matching column names (required by `@neon/realtime-drizzle`).

### Entity Relationships

```mermaid
erDiagram
    profiles ||--o{ programs : "creates (trainer_id)"
    programs ||--o{ lessons : "contains"
    profiles ||--o{ enrollments : "buys (client_id)"
    programs ||--o{ enrollments : "enrolled_in"
    profiles ||--o{ lesson_progress : "tracks (client_id)"
    lessons ||--o{ lesson_progress : "completed"
    profiles ||--o{ bookings : "books (client_id)"
    profiles ||--o{ bookings : "coaches (trainer_id)"
    profiles ||--o{ payments : "pays / earns"

    profiles {
        text id PK "Matches neon_auth.user.id"
        text role "client | trainer"
        text display_name
        text email
        text avatar_url
        text headline
        text specialty
        text bio
        integer session_rate_cents
        timestamptz created_at
    }
    programs {
        uuid id PK
        text trainer_id FK
        text slug UK
        text title
        text description
        text category
        text level
        text cover_image_url
        integer price_cents
        boolean published
        timestamptz created_at
    }
    lessons {
        uuid id PK
        uuid program_id FK
        text title
        text description
        text video_url
        text imagekit_file_id
        integer duration_seconds
        integer position
        boolean is_preview
        timestamptz created_at
    }
    enrollments {
        uuid id PK
        text client_id FK
        uuid program_id FK
        text trainer_id FK
        integer price_paid_cents
        text stripe_session_id UK
        timestamptz created_at
    }
    lesson_progress {
        uuid id PK
        text client_id FK
        uuid lesson_id FK
        uuid program_id FK
        boolean completed
        timestamptz completed_at
    }
    bookings {
        uuid id PK
        text client_id FK
        text trainer_id FK
        timestamptz scheduled_at
        integer duration_minutes
        integer price_paid_cents
        text status "confirmed | completed | cancelled"
        text stream_call_id UK
        text stripe_session_id UK
        timestamptz created_at
    }
    payments {
        uuid id PK
        text stripe_session_id UK
        text stripe_payment_intent_id
        text payer_id FK
        text trainer_id FK
        text kind "program | booking"
        uuid reference_id
        integer amount_cents
        text currency
        text status
        timestamptz created_at
    }
```

### Key Indexes & Constraints
- `programs`: `uniqueIndex("programs_slug_idx").on(table.slug)`, `index("programs_trainer_idx").on(table.trainer_id)`
- `lessons`: `index("lessons_program_position_idx").on(table.program_id, table.position)`
- `enrollments`: `uniqueIndex("enrollments_client_program_idx").on(table.client_id, table.program_id)`, `uniqueIndex("enrollments_stripe_session_idx").on(table.stripe_session_id)`
- `lesson_progress`: `uniqueIndex("lesson_progress_client_lesson_idx").on(table.client_id, table.lesson_id)`
- `bookings`:
  - Partial unique index: `uniqueIndex("bookings_trainer_slot_active_idx").on(table.trainer_id, table.scheduled_at).where(sql`${table.status} != 'cancelled'`)`
  - `uniqueIndex("bookings_stripe_session_idx").on(table.stripe_session_id)`
- `payments`: `uniqueIndex("payments_stripe_session_idx").on(table.stripe_session_id)`, `index("payments_trainer_created_idx").on(table.trainer_id, table.created_at)`

### Seed Script (`lib/db/seed.ts`)
- Idempotent upsert (`onConflictDoNothing`) runnable via `npm run db:seed` (`tsx lib/db/seed.ts`).
- Seeds **4 realistic trainers** (Strength & Hypertrophy, Athletic Mobility, Kettlebell Conditioning, Marathon Hybrid) with distinct session rates (\$75–\$140/hr), bios, and ImageKit cover/avatar URLs.
- Seeds **6 published workout programs** (\$29–\$99) with **3–4 ordered video lessons each** (lesson #1 marked `is_preview = true`) so visitors can immediately preview the adaptive video player, browse trainers, purchase programs, book 1-on-1 calls, and start Stream chats.

---

## 6. File & Route Structure

```text
repwise/
├── neon.ts                                 # Neon Auth + Realtime IaC config
├── drizzle.config.ts                       # Drizzle Kit config (uses DATABASE_URL_UNPOOLED)
├── next.config.ts                          # Wrapped with withSentryConfig() + ImageKit remotePatterns
├── proxy.ts                                # Next.js 16 Proxy using Neon auth.middleware()
├── instrumentation.ts                      # Sentry server + edge init
├── instrumentation-client.ts               # Sentry browser init + Session Replay + router transition hook
├── PLAN.md                                 # This plan
│
├── lib/
│   ├── db/
│   │   ├── index.ts                        # pg Pool + Vercel attachDatabasePool + Drizzle instance ("server-only")
│   │   ├── schema.ts                       # Drizzle schema (snake_case keys)
│   │   └── seed.ts                         # Idempotent demo trainers, programs & lessons seed
│   ├── auth/
│   │   ├── server.ts                       # createNeonAuth() + getCurrentProfile() helper ("server-only")
│   │   └── client.ts                       # createAuthClient() from @neon/auth/next
│   ├── realtime/
│   │   ├── server.ts                       # createRealtime({ adapter: drizzleAdapter() }) ("server-only")
│   │   └── queries.ts                      # Sealed Drizzle queries (marketplace, trainer bookings, trainer enrollments, trainer payments)
│   ├── stripe/
│   │   ├── client.ts                       # Stripe server SDK instance ("server-only")
│   │   └── fulfill.ts                      # Shared idempotent fulfillCheckoutSession(sessionId)
│   ├── stream/
│   │   └── server.ts                       # Stream Chat + Stream Video Node clients & upsert/token helpers ("server-only")
│   ├── imagekit/
│   │   └── server.ts                       # ImageKit server SDK for upload auth params ("server-only")
│   └── utils.ts                            # cn(), formatCurrency(), formatDuration(), slot helpers
│
├── app/
│   ├── layout.tsx                          # Dark Athletic Editorial shell, fonts (Syne/Plus Jakarta Sans + Geist Mono), RealtimeRoot, Navbar, Toaster
│   ├── globals.css                         # Tailwind v4 + Dark Athletic Editorial design tokens
│   ├── global-error.tsx                    # Sentry error capture boundary
│   ├── page.tsx                            # Public Discovery Home (Hero + Suspense-wrapped Live Marketplace Catalog)
│   │
│   ├── auth/
│   │   ├── sign-in/page.tsx                # Email/password + Google OAuth sign-in
│   │   └── sign-up/page.tsx                # Email/password + Google OAuth sign-up
│   ├── onboarding/page.tsx                 # 1-step role picker (Client vs Trainer) & profile setup
│   │
│   ├── trainers/[id]/page.tsx              # Public trainer profile, programs, Message button, 1-on-1 slot booking widget
│   ├── programs/[slug]/page.tsx            # Program overview + ImageKit video lesson player + completion checkboxes
│   ├── checkout/
│   │   ├── success/page.tsx                # Runs idempotent fulfillCheckoutSession(), confirms access/booking & links to program/call/chat
│   │   └── cancel/page.tsx                 # Clean return link on cancelled checkout
│   │
│   ├── dashboard/
│   │   ├── page.tsx                        # Role router -> redirects to /dashboard/trainer or /dashboard/client (or /onboarding)
│   │   ├── client/page.tsx                 # Enrolled programs with progress bars + confirmed 1-on-1 bookings ("Join Call")
│   │   └── trainer/
│   │       ├── page.tsx                    # Live Trainer Command Center (Neon Realtime earnings, clients, bookings, programs)
│   │       ├── programs/new/page.tsx       # Create program + ImageKit cover upload
│   │       └── programs/[id]/page.tsx      # Edit program + manage/reorder lessons + ImageKit direct video upload
│   │
│   ├── messages/page.tsx                   # Full Stream Chat experience (channel list, threads, replies, reactions, "Join Call" CTA)
│   ├── calls/[bookingId]/page.tsx          # Dedicated Stream Video 1-on-1 call room (pre-join preview + active call controls)
│   │
│   └── api/
│       ├── auth/[...path]/route.ts         # Neon Auth catch-all proxy (GET, POST, PUT, DELETE, PATCH)
│       ├── onboarding/route.ts             # POST create/update profile role & trainer details
│       ├── programs/
│       │   ├── route.ts                    # GET public programs, POST create program (trainer only)
│       │   └── [id]/
│       │       ├── route.ts                # PATCH/DELETE program (owner trainer only)
│       │       └── lessons/route.ts        # POST create lesson / DELETE lesson (owner trainer only)
│       ├── progress/route.ts               # POST toggle lesson completion (enrolled client only)
│       ├── bookings/
│       │   └── slots/route.ts              # GET booked slots for trainer + date
│       ├── stripe/
│       │   ├── checkout/route.ts           # POST create Stripe Checkout session (kind: "program" | "booking")
│       │   └── webhook/route.ts            # POST Stripe webhook (checkout.session.completed)
│       ├── stream/
│       │   ├── token/route.ts              # POST upsert user + return Stream Chat & Video token
│       │   └── channel/route.ts            # POST get-or-create 1-on-1 DM channel between client & trainer
│       ├── imagekit/
│       │   └── auth/route.ts               # GET signed { token, expire, signature } for direct browser upload (trainer only)
│       ├── realtime/
│       │   ├── marketplace/route.ts        # POST renew sealed public marketplace programs query
│       │   └── trainer/route.ts            # POST renew sealed trainer dashboard queries (validates session + userId)
│       └── sentry-demo/route.ts            # Optional dev-gated endpoint to demonstrate Sentry error + Seer debugging on camera
│
└── components/
    ├── ui/                                 # shadcn/ui primitives (button, card, badge, input, textarea, dialog, tabs, avatar, skeleton, progress)
    ├── layout/
    │   ├── navbar.tsx                      # Top navigation bar (role-aware links, Sign In / User Menu, full-reload sign-out)
    │   └── realtime-root.tsx               # "use client" RealtimeProvider with useState(() => createRealtimeClient(...))
    ├── marketplace/
    │   ├── live-catalog.tsx                # Client component using useLiveQuery() for real-time published programs + filters
    │   ├── program-card.tsx                # Dark editorial card with ImageKit optimized cover & price badge
    │   └── trainer-card.tsx                # Trainer showcase card with specialty, rate & quick links
    ├── programs/
    │   ├── lesson-player.tsx               # ImageKit adaptive video player + playlist + optimistic completion toggle
    │   └── buy-program-button.tsx          # Triggers /api/stripe/checkout (kind: "program")
    ├── bookings/
    │   └── booking-widget.tsx              # Date picker + 60-min time slot grid (disables booked slots) + Checkout trigger
    ├── trainer/
    │   ├── live-dashboard.tsx              # Neon Realtime trainer metrics, live earnings, live bookings & live enrollments
    │   ├── program-form.tsx                # Program CRUD form with ImageKit cover uploader
    │   └── lesson-manager.tsx              # Lesson list + direct ImageKit video uploader with progress bar
    ├── media/
    │   └── imagekit-uploader.tsx           # Reusable direct-to-ImageKit upload component (images & videos)
    ├── stream/
    │   ├── chat-workspace.tsx              # Stream Chat UI with dark editorial theme overrides, threads, replies & reactions
    │   └── video-call-room.tsx             # Stream Video 1-on-1 call UI (Device preview, SpeakerLayout, CallControls, Leave)
    └── sentry/
        └── sentry-user-sync.tsx            # Syncs authenticated userId & role to Sentry.setUser()
```

---

## 7. Integration Blueprints

### A. Neon Postgres + Drizzle (`lib/db/index.ts`)
- Runtime uses **pooled** `DATABASE_URL` via `pg.Pool`, wrapped with `attachDatabasePool(pool)` from `@vercel/functions` for Vercel Fluid compute safety.
- Replace `sslmode=require` with `sslmode=verify-full` and attach `pool.on("error", ...)` so scale-to-zero idle disconnects never crash the process.
- Migrations (`drizzle.config.ts` / `npx drizzle-kit push` or `migrate`) strictly use **direct** `DATABASE_URL_UNPOOLED`.

### B. Neon Auth + Next.js 16 `proxy.ts`
- `lib/auth/server.ts` exports `auth = createNeonAuth({ baseUrl: process.env.NEON_AUTH_BASE_URL!, cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! } })`.
- `app/api/auth/[...path]/route.ts` exports `export const { GET, POST, PUT, DELETE, PATCH } = auth.handler()`.
- `proxy.ts` protects private routes while leaving public discovery and webhook routes open:
  ```ts
  import { auth } from "@/lib/auth/server";

  export default auth.middleware({
    loginUrl: "/auth/sign-in",
    publicRoutes: [
      "/",
      "/trainers",
      "/programs",
      "/api/stripe/webhook",
      "/api/realtime/marketplace",
      "/api/bookings/slots",
    ],
  });

  export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
  };
  ```
- Every protected Route Handler **independently** calls `await auth.getSession()` and verifies profile role/ownership before reading or mutating data.
- **Onboarding Gate**: `getCurrentProfile()` fetches the `profiles` row for `session.user.id`. Any authenticated user without a profile row is redirected to `/onboarding`.
- **Session Transitions**: Sign-in completion and Sign-out both trigger `window.location.assign(...)` to guarantee a clean `RealtimeProvider` reset.

### C. Neon Realtime (`@neon/realtime` + `@neon/realtime-drizzle`)
- **Live Marketplace (`/`)**:
  - Server Component inside `<Suspense>` calls `connection()`, runs & seals `publishedProgramsQuery()` in parallel (`Promise.all`), and passes `{ initialData, sealedQuery }` to `<LiveCatalog />`.
  - `<LiveCatalog />` holds the initial `sealedQuery` in `useState` and renews via `POST /api/realtime/marketplace`.
  - **Demo moment**: Trainer publishes a new program -> `/` shows the new program card instantly with a subtle "LIVE" indicator.
- **Live Trainer Dashboard (`/dashboard/trainer`)**:
  - Server Component inside `<Suspense>` authenticates trainer, runs & seals three authorized queries scoped to `trainer_id = session.user.id`:
    1. `trainerPaymentsQuery(trainerId)` (live total revenue + recent transactions)
    2. `trainerBookingsQuery(trainerId)` (live upcoming 1-on-1 bookings + client info)
    3. `trainerEnrollmentsQuery(trainerId)` (live enrolled clients & program count)
  - Renewal endpoint `POST /api/realtime/trainer` checks `session.user.id === body.userId` (returning `401` on mismatch -> triggers `window.location.reload()` and stops renewal retries).
  - **Demo moment**: Client completes Stripe Checkout in Window B -> Trainer's total earnings, client list, and 1-on-1 booking row appear instantaneously in Window A without refreshing.

### D. Stripe Checkout & Idempotent Fulfillment (`lib/stripe/fulfill.ts`)
- `POST /api/stripe/checkout` accepts `{ kind: "program", programId }` or `{ kind: "booking", trainerId, scheduledAt }`:
  - Validates auth + prevents duplicate enrollment or already-booked slot.
  - Creates Stripe Checkout Session (`mode: "payment"`) with signed metadata (`kind`, `clientId`, `trainerId`, `programId` or `scheduledAt`) and sets `success_url: "${APP_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}"`.
- **Single Idempotent Helper** `fulfillCheckoutSession(stripeSessionId)`:
  1. Fetches Stripe Checkout Session (`stripe.checkout.sessions.retrieve(stripeSessionId)`), confirms `payment_status === "paid"`.
  2. Checks if `payments` already has `stripe_session_id` — if so, returns existing fulfillment result immediately (100% idempotent).
  3. Inside a DB transaction:
     - Inserts `payments` row (`status = 'paid'`).
     - If `kind === "program"`: attempts `INSERT INTO enrollments ... ON CONFLICT (client_id, program_id) DO NOTHING RETURNING id`. If no row is inserted (a concurrent Checkout session already created the enrollment under a different `stripe_session_id`), triggers an **idempotent Stripe refund** (`stripe.refunds.create({ payment_intent }, { idempotencyKey: "refund-duplicate-program-" + stripeSessionId })`), marks the duplicate `payments` row `status = 'refunded'` for reconciliation, logs to Sentry, and redirects cleanly to the existing enrollment without double-charging the user.
     - If `kind === "booking"`: generates `stream_call_id = "repwise-booking-" + crypto.randomUUID()` and inserts `bookings` (`status: "confirmed"`). If a simultaneous checkout hits the `(trainer_id, scheduled_at)` partial unique index (`23505`), catches the conflict, issues an **idempotent Stripe refund** (`stripe.refunds.create({ payment_intent }, { idempotencyKey: "refund-booking-conflict-" + stripeSessionId })`), records `payments.status = 'refunded'` for reconciliation, logs to Sentry, and surfaces a clear refund-confirmed conflict state on `/checkout/success`.
  4. Best-effort pre-creates the Stream DM channel between client & trainer (failures logged to Sentry, never rolling back payment fulfillment).
- Called by **both**:
  - `POST /api/stripe/webhook` (verifies `stripe-signature` header on `checkout.session.completed`)
  - `/checkout/success` Server Component (so local dev works seamlessly even if a viewer forgets `stripe listen`).

### E. Stream Chat & Stream Video
- **Server Token Minting (`POST /api/stream/token`)**:
  - Requires authenticated profile -> upserts user in Stream Chat & Stream Video with `{ id: profile.id, name: profile.display_name, image: profile.avatar_url, role: "user" }` -> returns `{ apiKey, token, user }`.
- **Chat (`/messages`)**:
  - `POST /api/stream/channel` accepts `{ targetUserId }`, verifies both profiles exist, creates/retrieves deterministic 1-on-1 `messaging` channel with `members: [currentUser.id, targetUserId]`.
  - Uses `stream-chat-react` `<Chat>`, `<ChannelList>`, `<Channel>`, `<Window>`, `<MessageList>`, `<MessageInput>`, `<Thread>` with **reactions, quoted replies, and threads** enabled out of the box, styled to match our Dark Athletic Editorial surfaces.
  - Custom channel header checks if an active 1-on-1 booking exists between the two users and displays a direct **"Join 1-on-1 Video Call"** button.
- **1-on-1 Video Calls (`/calls/[bookingId]`)**:
  - Server Component verifies current user is either `booking.client_id` or `booking.trainer_id` and booking is confirmed.
  - Client mounts `@stream-io/video-react-sdk` `<StreamVideo>` + `<StreamCall>` using `booking.stream_call_id` (call type `"default"`), with a clean **Pre-Join Lobby** (camera/mic toggle preview) -> **In-Call View** (`SpeakerLayout` + `CallControls` + End Call returning to dashboard). Accessible anytime once booked for effortless tutorial demos.

### F. ImageKit Media Pipeline
- **Upload Auth (`GET /api/imagekit/auth`)**:
  - Authenticated trainers (and clients updating avatars) fetch `{ token, expire, signature, publicKey }` generated by `getUploadAuthParams()` from `@imagekit/next/server`.
- **Direct Browser Uploader (`components/media/imagekit-uploader.tsx`)**:
  - Uses `upload()` from `@imagekit/next` with real-time progress bar (`onProgress`), organized into folders (`/repwise/avatars`, `/repwise/covers`, `/repwise/lessons`), returning `{ url, fileId }`.
- **Optimized Delivery & Adaptive Video Player**:
  - Public images (avatars, program covers) render via `@imagekit/next` `<Image>` with automatic WebP/AVIF format & responsive sizing.
  - Free preview lessons (`is_preview = true`) may use public ImageKit delivery; **all non-preview lessons are stored as private ImageKit files** and served only via short-lived server-signed ImageKit URLs generated after verifying `enrollments` (or trainer ownership). Video playback renders inside a cinema-frame adaptive player with poster thumbnail transformation (`ik-thumbnail.jpg`), playlist, and progress tracking.

### G. Sentry Observability & Automated Debugging
- **Full Next.js 16 Setup**:
  - `next.config.ts` wrapped with `withSentryConfig(...)` (source map upload when `SENTRY_AUTH_TOKEN` is set, tunnel route `/monitoring` optional to avoid ad-blockers).
  - `instrumentation.ts` initializes Sentry for `nodejs` and `edge` runtimes (`onRequestError = Sentry.captureRequestError`).
  - `instrumentation-client.ts` initializes browser Sentry with `tracesSampleRate: 1.0`, `replaysSessionSampleRate: 0.1`, `replaysOnErrorSampleRate: 1.0`, and `onRouterTransitionStart = Sentry.captureRouterTransitionStart`.
  - `app/global-error.tsx` captures React render errors via `Sentry.captureException(error)`.
- **Rich Context & Breadcrumbs**:
  - `SentryUserSync` calls `Sentry.setUser({ id, email, role })` on authenticated pages.
  - Critical flows (Stripe checkout/fulfillment, Stream token/channel creation, ImageKit upload errors, Neon Realtime status errors) attach `Sentry.addBreadcrumb(...)` and structured tags (`feature: "stripe" | "stream" | "imagekit" | "realtime"`).
- **Automated Debugging Workflow (YouTube Demo Segment)**:
  - Include a clean, optional demo flow (or controlled bug reproduction) showing Sentry capturing an unhandled API/UI exception with full stack trace + Session Replay + user context, then inspecting/diagnosing it via **Sentry Seer** / **Sentry CLI / MCP** to generate and verify the fix automatically.

---

## 8. Visual Design System — Dark Athletic Editorial

- **Aesthetic Inspiration**: Whoop / Equinox / Peloton — high-contrast editorial minimalism, tactile dark surfaces, sharp hairline borders, zero generic SaaS gradients.
- **Color Palette (CSS Variables in `app/globals.css`)**:
  - Canvas background: `#09090B` (Deep Obsidian)
  - Elevated surface / cards: `#111114` with `1px solid rgba(255,255,255,0.08)` borders
  - Subtle hover surface: `#18181C`
  - Primary foreground: `#FAFAFA` (Crisp Off-White)
  - Muted secondary text: `#A1A1AA`
  - Signature athletic accent: `#D9F99D` / `#BEF264` (Electric Volt Lime — used sparingly for primary CTAs, LIVE pulse badges, active lesson indicators, and revenue highlights; dark `#09090B` text on lime buttons for AAA contrast)
  - Status tones: Emerald `#34D399` (confirmed/live), Amber `#FBBF24` (pending), Rose `#FB7185` (destructive/error)
- **Typography**:
  - Display / Headings: `Space Grotesk` or `Plus Jakarta Sans` (tight tracking `-0.03em`, bold athletic authority)
  - Body: `Inter` / `Geist Sans`
  - Metrics / Prices / Durations / Timestamps: `Geist Mono` with `tabular-nums`
- **Motion & Polish**:
  - Subtle `animate-pulse` dot on Neon Realtime `LIVE` indicators.
  - Clean skeleton fallbacks inside `<Suspense>` boundaries matching exact card dimensions (zero layout shift).

---

## 9. Phased Build Order (Structured for a 2-Hour Course)

| Phase | Milestone | Deliverable |
| :--- | :--- | :--- |
| **Phase 1** | **Foundation, Design Tokens & UI Kit** | Install packages, init `shadcn/ui`, configure Dark Athletic Editorial theme in `app/globals.css`, update `next.config.ts` (ImageKit + Sentry), build Navbar & shell. |
| **Phase 2** | **Neon Postgres, Drizzle Schema & Seed** | Configure `neon.ts`, `lib/db/index.ts` (pooled + `attachDatabasePool`), `lib/db/schema.ts`, push schema with `drizzle-kit`, run `lib/db/seed.ts`. |
| **Phase 3** | **Neon Auth, `proxy.ts` & Onboarding** | Wire `/api/auth/[...path]`, `proxy.ts`, custom Sign-In / Sign-Up pages (Email + Google), and 1-step `/onboarding` role & trainer profile setup. |
| **Phase 4** | **Public Discovery Home & Neon Realtime** | Build `<RealtimeRoot>`, sealed marketplace query + renewal route, `/` Hero + live `<LiveCatalog>`, and `/trainers/[id]` public profile page. |
| **Phase 5** | **ImageKit Media & Trainer Studio CRUD** | Wire `/api/imagekit/auth`, build reusable `<ImageKitUploader>`, Trainer Program create/edit pages, Lesson upload/order manager, and `/programs/[slug]` adaptive video lesson player + completion tracking. |
| **Phase 6** | **Stripe Checkout & Live Trainer Dashboard** | Build `/api/stripe/checkout`, `/api/stripe/webhook`, shared idempotent `fulfillCheckoutSession()`, `/checkout/success`, 1-on-1 slot `<BookingWidget>`, Client Dashboard, and **Live Trainer Dashboard** (Neon Realtime earnings/bookings/clients). |
| **Phase 7** | **Stream Chat & 1-on-1 Stream Video Calls** | Wire `/api/stream/token` & `/api/stream/channel`, build `/messages` (reactions, replies, threads, dark theme + Join Call CTA), and `/calls/[bookingId]` Stream Video room. |
| **Phase 8** | **Sentry Observability, Polish & Verification** | Finalize Sentry client/server/edge instrumentation, user tagging, breadcrumbs, `global-error.tsx`, run full verification suite, and prepare Vercel deployment checklist. |

---

## 10. Verification Plan (Definition of Done)

### Automated Build & Static Checks
1. **TypeScript check**: `npx tsc --noEmit` passes with 0 errors.
2. **Lint check**: `npm run lint` passes with 0 errors.
3. **Database seed check**: `npm run db:seed` runs cleanly and is idempotent when executed twice.
4. **Production build**: `npm run build` completes cleanly with `cacheComponents: true` (verifying zero un-suspended `cookies()`/`getSession()` calls and zero React 19 / Next.js 16 bundling errors).

### End-to-End Manual Walkthrough Checklist
- **Auth & Onboarding**:
  - [ ] Visitor can browse `/`, trainer profiles, and preview lesson #1 without signing in.
  - [ ] Sign up as **Client** (Email/Password) -> redirected to `/onboarding` -> lands on `/dashboard/client`; session persists across reload.
  - [ ] Sign up as **Trainer** in an incognito window (or Google OAuth) -> completes `/onboarding` with specialty & rate -> lands on `/dashboard/trainer`.
  - [ ] Signing out triggers a full reload and redirects protected routes (`/dashboard/*`, `/messages`, `/calls/*`) to `/auth/sign-in`.
- **ImageKit & Neon Realtime Catalog**:
  - [ ] Trainer creates a program, uploads a cover image and a short MP4 video lesson directly to ImageKit, and publishes it.
  - [ ] Open `/` in another tab -> new program appears **live** without refreshing.
- **Stripe Checkout & Live Trainer Dashboard**:
  - [ ] Trainer keeps `/dashboard/trainer` open.
  - [ ] Client purchases the program via Stripe test card `4242...` -> `/checkout/success` unlocks all lessons -> Trainer's earnings & enrolled client count update **live** without refreshing.
  - [ ] Client watches the ImageKit video lesson and toggles completion checkboxes -> progress bar updates and persists on reload.
  - [ ] Client books a 60-min 1-on-1 session via Stripe Checkout -> slot becomes unavailable for other bookings -> Trainer's bookings list & earnings update **live**.
- **Stream Chat & 1-on-1 Video**:
  - [ ] Client messages Trainer in `/messages` -> test emoji reactions, quoted replies, and threaded replies between both windows.
  - [ ] Both Client and Trainer click **Join 1-on-1 Call** -> connect inside `/calls/[bookingId]` with camera/mic controls.
- **Sentry & Deployment**:
  - [ ] Trigger a test error -> verify exception, user/role tags, breadcrumbs, and Session Replay appear in Sentry (ready for Seer / MCP debugging demo).
  - [ ] Verify Vercel env vars + Neon Auth trusted domain + Neon Realtime `allowedOrigins` are documented for production deployment.
