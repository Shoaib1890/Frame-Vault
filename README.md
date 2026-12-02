# FrameVault

> Editorial event photography workflow & PIN-protected client gallery platform.

FrameVault is a full-stack web application built for photography studios and event teams. Studio admins organize events, assign photographers, curate the final cut, and publish private client galleries behind a 6-digit PIN—giving clients a clean, distraction-free viewing experience with no account required.

![Next.js](https://img.shields.io/badge/Next.js-16-181615?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-181615?style=flat-square&logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-7-181615?style=flat-square&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-181615?style=flat-square&logo=postgresql)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-181615?style=flat-square&logo=tailwindcss)

---

## Key Features

- **Studio Event Management & Instant Invites** — Create event workspaces, monitor upload and curation metrics, and add photographers directly by email (new emails automatically generate a single-use onboarding invite link).
- **Direct-to-Cloud Team Uploads** — Photographers drag and drop images straight to Cloudinary using server-signed upload parameters, persisting only metadata in PostgreSQL.
- **Contact-Sheet Photo Curation** — Review all event uploads in one place, filter by selection status, inspect full-resolution previews, and toggle individual or bulk selections.
- **PIN-Protected Client Galleries** — Generate or enter a 6-digit PIN (hashed with bcrypt), sync curated selections, and publish a unique shareable gallery slug.
- **Editorial Client Lightbox** — Clients unlock galleries with a PIN and browse in a dark studio viewer with keyboard navigation (`←`, `→`, `Esc`) and original-file downloads.
- **Role-Based Access Control** — Server-side RBAC and ownership verification enforced on every API route and dashboard view.

---

## Roles & Permissions

| Role | Access Scope |
|------|--------------|
| **Studio Admin** | Create and manage events, assign/remove photographers, review all event photos, curate selections, set gallery PINs, and publish client galleries. |
| **Photographer (Team Member)** | Access assigned events only; upload photos via signed Cloudinary requests and view own uploads. |
| **Client (Public)** | Unlock a published gallery using its shareable link and 6-digit PIN; view curated photos only—no login required. |

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, Radix UI primitives, Lucide icons |
| API & Validation | Next.js Route Handlers, Zod |
| Database & ORM | PostgreSQL 16, Prisma ORM (`@prisma/adapter-pg`) |
| Authentication | bcryptjs password/PIN hashing, HS256 JWT in HTTP-only cookies (`jose`) |
| Media Delivery | Cloudinary signed uploads & transformed thumbnails |
| Testing | Vitest integration suite against PostgreSQL |

---

## System Architecture

```mermaid
flowchart LR
  subgraph clients [Clients]
    Staff[Admin & Photographer Browser]
    Client[Client Gallery Browser]
  end

  subgraph app [FrameVault — Next.js App Router]
    UI[Editorial Studio UI]
    API[REST API Route Handlers]
    Auth[JWT Sessions & RBAC]
  end

  subgraph infra [External Services]
    DB[(PostgreSQL)]
    CDN[Cloudinary CDN]
  end

  Staff --> UI
  Client --> UI
  UI --> API
  API --> Auth
  API --> DB
  Staff -->|signed direct upload| CDN
  Client -->|optimized delivery| CDN
```

### Request Flows

1. **Staff Authentication** — Passwords are verified with bcrypt and stored in a signed HTTP-only `framevault_session` cookie (`SameSite=Lax`, `Secure` in production).
2. **Signed Photo Uploads** — An assigned photographer requests signed upload parameters (`GET /api/events/:id/photos?action=upload-signature`), uploads the binary directly to Cloudinary under `framevault/events/:eventId`, and registers the photo metadata via `POST /api/events/:id/photos`.
3. **Client Gallery Access** — Submitting the 6-digit PIN hits `POST /api/gallery/:slug/verify` (rate-limited), verifies against the bcrypt `pinHash`, and issues a short-lived gallery-scoped `framevault_gallery_access` cookie bound strictly to that gallery `slug`.

---

## Data Model

| Model | Purpose |
|-------|---------|
| `User` | Staff accounts with `ADMIN` or `TEAM_MEMBER` role and hashed passwords. |
| `Event` | Photography event owned by an admin; central hub for members, photos, and gallery. |
| `EventMember` | Join table assigning photographers to specific events. |
| `Photo` | Cloudinary asset URL, public ID, file metadata, uploader reference, and `selected` curation flag. |
| `Gallery` | One-to-one with `Event`; stores unique public `slug`, bcrypt `pinHash`, and `published` state. |
| `GalleryPhoto` | Curated snapshot of selected photos exposed to verified clients. |

---

## Project Structure

```text
src/
├── app/
│   ├── (public)/        # Landing page, login, register, and /gallery/[slug] client viewer
│   ├── (dashboard)/     # Role-guarded /admin and /team studio workspaces
│   └── api/             # REST endpoints for auth, events, members, photos, and galleries
├── components/
│   ├── layout/          # BrandMark, AppShell, PublicShell
│   └── ui/              # Editorial Studio UI primitives (Button, Card, Badge, Input, States)
├── lib/                 # Auth/gallery JWT sessions, RBAC guards, Cloudinary helpers, Zod schemas
├── server/services/     # Domain service layer (auth, event, photo, gallery)
└── types/               # Shared DTO and response types
prisma/
├── schema.prisma        # PostgreSQL schema
└── seed.ts              # Local demo data seeder
tests/                   # Vitest integration tests (auth, RBAC, photos, galleries)
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 16 (local installation, Neon, or Docker)
- A [Cloudinary](https://cloudinary.com) account

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd framevault
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

```env
DATABASE_URL="postgresql://framevault:framevault@localhost:5432/framevault"
DIRECT_URL="postgresql://framevault:framevault@localhost:5432/framevault"
AUTH_SECRET="replace-with-a-long-random-secret"

CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"

NEXT_PUBLIC_APP_URL="http://localhost:3000"
DEMO_GALLERY_PIN="482917"
```

> If you want a quick local PostgreSQL instance, run `docker compose up -d`.

### 3. Push schema and seed demo data

```bash
npm run db:push
npm run db:seed
```

The seed script creates a sample event, demo accounts, and a published client gallery (printing the live `/gallery/<slug>` path in your terminal):

| Role | Email | Password |
|------|-------|----------|
| Studio Admin | `admin@framevault.demo` | `Admin123!` |
| Photographer | `member@framevault.demo` | `Member123!` |

Default demo gallery PIN: `482917` (configurable via `DEMO_GALLERY_PIN`).

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Testing

Run the Vitest integration suite against a **local or dedicated test PostgreSQL database**:

```bash
npm test
```

The test harness verifies authentication, role boundaries, photographer upload scoping, gallery publication rules, PIN verification, and cross-gallery cookie isolation. A safety guard in `tests/helpers/db.ts` prevents accidentally wiping non-local production databases.

---

## Security Highlights

- **Server-side RBAC & ownership checks** on every protected route and service method.
- **Zero plain-text secrets** — both user passwords and 6-digit gallery PINs are hashed with bcrypt.
- **Per-slug gallery session isolation** — a verified client cookie for Gallery A cannot read photos from Gallery B.
- **No metadata leakage** — unpublished galleries return `404`; unverified requests never receive photo URLs.
- **PIN verification rate limiting** to protect client galleries against brute-force guessing.

---

## License

MIT
