# CLAUDE.md — SyntaxPress Project Context

## What This Is

SyntaxPress is a print-on-demand ecommerce business selling custom t-shirts, sweatshirts, bumper stickers, mugs, and wall art. The designs feature artfully typeset sayings across niche, interest-based, and gift-oriented themes. Original photography may be added as a future design direction.

This repository contains the **SyntaxPress Next.js storefront** and **admin command center** — a unified application that serves two purposes:

1. **Customer-facing storefront** at `/` — a Next.js 14 App Router site backed by Shopify's Storefront API, hosted on Vercel, with Printful handling fulfillment.
2. **Admin staging dashboard** at `/admin/*` — a production pipeline for managing design batches ("runs"), generating platform-specific assets, templating listing copy, and publishing to multiple marketplaces.

The storefront works independently — if Supabase isn't configured, the admin dashboard simply shows a "not configured" page and the storefront is unaffected.

---

## Architecture

```
Vercel (Hosting)
├── Next.js 14 (App Router)
│   ├── / — Customer storefront (Server Components)
│   ├── /admin/* — Staging dashboard (Server Components + Client Components)
│   └── /api/* — Webhooks, revalidation
│
├── Shopify Storefront API (GraphQL) — products, cart, checkout
├── Supabase — auth, database, file storage (admin only)
├── Printful API — fulfillment, mockup generation
└── Etsy Open API v3 — programmatic listing creation (future)
```

### Multi-Platform Strategy

Products are listed on 6 platforms. Two have APIs (Shopify, Etsy), four are manual upload (Redbubble, TeePublic, Society6, Zazzle). The staging dashboard generates upload-ready asset packages for all platforms from a single design source file.

### Two-Track Roadmap

- **Revenue path (current):** Etsy + Printful as primary, Next.js/Shopify storefront, Redbubble/TeePublic/Society6 as secondary. Pinterest for traffic. Craft fairs for local sales.
- **Enterprise/learning path (Phase 2, future):** Replace Shopify with Saleor (open-source headless commerce), Docker, Terraform, Stripe, Sanity CMS — as a developer portfolio piece.

---

## Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Framework | Next.js 14, App Router | TypeScript, Server Components + Client Components |
| Styling | Tailwind CSS | Custom design system: ink/press/paper palette, Cormorant Garamond + JetBrains Mono fonts |
| Commerce | Shopify Storefront API | GraphQL, cart with optimistic updates, ISR + webhook revalidation |
| Database | Supabase (Postgres) | Admin dashboard only — designs, runs, templates, exports |
| Auth | Supabase Auth | Email/password, RLS on every table, role hierarchy (owner > editor > viewer) |
| Storage | Supabase Storage | Design source files and generated exports |
| Fulfillment | Printful API | Live fulfillment — product sync to Shopify, mockup generation, order routing |
| Validation | Zod | Input validation on all service methods |
| Testing | Vitest + React Testing Library | Unit tests with mocked Supabase client |
| Hosting | Vercel | Auto-deploy from GitHub |

---

## Project Structure

```
syntaxpress/
├── src/
│   ├── app/                              # Next.js App Router
│   │   ├── layout.tsx                    # Root layout (fonts, cart provider)
│   │   ├── page.tsx                      # Home page
│   │   ├── products/                     # Product listing + detail pages
│   │   ├── collections/                  # Collection listing + detail pages
│   │   ├── cart/                         # Cart page
│   │   ├── about/                        # About / FAQ / Contact
│   │   ├── admin/                        # Admin dashboard (behind auth)
│   │   │   ├── layout.tsx                # Admin layout (no storefront chrome)
│   │   │   ├── login/                    # Login page
│   │   │   ├── dashboard/               # Dashboard overview
│   │   │   ├── designs/                  # Design library
│   │   │   └── not-configured/          # Shown when Supabase vars missing
│   │   └── api/revalidate/              # Shopify webhook handler
│   ├── components/
│   │   ├── layout/                       # Header, Footer, Logo
│   │   ├── product/                      # ProductCard, Grid, Gallery, Actions
│   │   ├── cart/                         # CartProvider, CartButton
│   │   ├── home/                         # Hero, FeaturedCollections
│   │   └── admin/                        # AdminSidebar, AdminShell, LoginForm
│   ├── lib/
│   │   ├── shopify/                      # Shopify client, queries, fragments, actions
│   │   ├── supabase/                     # Supabase clients (server, browser, middleware, service-role)
│   │   ├── admin/
│   │   │   ├── repositories/            # Data access (BaseRepository → Design, Run, etc.)
│   │   │   ├── services/                # Business logic (AuthService, DesignService, RunService)
│   │   │   │   ├── import/              # Spreadsheet parser, file matcher
│   │   │   │   └── template-engine.ts   # {{placeholder}} listing copy generator
│   │   │   └── validators/              # Zod schemas
│   │   └── utils/                        # Formatting, classnames
│   ├── middleware.ts                     # Auth protection for /admin routes
│   ├── types/
│   │   ├── index.ts                     # Shopify types
│   │   └── database.ts                  # Supabase table types
│   └── styles/globals.css               # Tailwind + custom components
├── supabase/migrations/                  # SQL migration files (run in order)
│   ├── 001_initial_schema.sql           # admin_users, designs, exports, listings + RLS
│   ├── 002_bootstrap_owner.sql          # Auto-promote first user to owner
│   └── 003_run_system.sql              # runs, run_designs, templates, export_specs
├── __tests__/                            # Vitest test files
├── vitest.config.ts
├── tailwind.config.ts
├── next.config.js
├── .env.example
└── package.json
```

---

## Design Principles

### Code Style

- **Modular**: Each concern has its own file and module boundary. Repositories don't know about services. Services don't know about UI.
- **DRY**: Shared patterns extracted. `BaseRepository` provides the Supabase client and `unwrap()` for error handling. `createRepositories()` and `createServices()` wire the dependency graph from one client instance.
- **SOLID**:
  - Single Responsibility: repositories handle data, services handle logic, validators handle input.
  - Open/Closed: new platforms added by inserting rows in `export_specs`, not changing code.
  - Dependency Inversion: services accept repository interfaces, not concrete Supabase calls. Tests inject mocks.
- **TDD**: Tests exist for validators, services, template engine, and import pipeline. Run `npm test`.
- **Fail gracefully**: Shopify calls return empty arrays on error instead of crashing. Admin routes show "not configured" instead of throwing when Supabase is missing.

### Design System

- **Fonts**: Cormorant Garamond (display/headings), DM Sans (body), JetBrains Mono (labels/CTAs/prices)
- **Colors**: Ink palette (warm near-black → cream), Press accent (#c4451a), Paper backgrounds (#faf8f5)
- **Components**: `.btn-press`, `.btn-outline`, `.mono-label`, `.rule-line`, `.product-card`
- **Principle**: The storefront should feel like a typography studio's shop, not a generic Shopify theme.

---

## Key Domain Concepts

### Runs

A **run** (or "batch") is a production container for one or more designs being processed through the staging pipeline. Every design enters the system through a run. The run defines target platforms, tracks aggregate progress, and provides a historical record. Runs follow a state machine: `planning → in_progress → completed → archived`.

### The 5-Step Wizard

Every design in a run goes through 5 steps:
1. **Intake** — upload source TIFF, enter metadata (title, collection, who/what/when)
2. **Assets** — auto-generate platform-specific image exports via Sharp
3. **Copy** — fill listing templates per platform (title, description, tags)
4. **Stage** — publish via API (Shopify, Etsy) or stage copy-to-clipboard packages (Redbubble, etc.)
5. **Verify** — paste back live URLs, mark platforms as published

### Templates

Listing copy templates use `{{placeholder}}` syntax: `{{title}}`, `{{who}}`, `{{collection}}`, etc. Templates are per-platform, stored in the database, and applied during Step 3 of the wizard.

### Bulk Import

Runs can be populated from an Excel spreadsheet (`.xlsx`) plus a ZIP of source files. The parser detects sheets by header structure (not name), maps columns to fields, matches files by slug/pattern/fuzzy matching, and determines which wizard step each design starts at based on data completeness.

---

## Integration Points

### Gang Sheet Processor (External Project)

A separate project (to be added to this repo) that automates the processing of Adobe Illustrator-based gang sheets into print-ready PNG files for Printful/Printify. Uses ExtendScript (`.jsx`) files to batch-process multiple gang sheets in a single run.

### Dashboard Integration Path

```
Design Source (TIFF)
    │
    ├──▸ Staging Dashboard (existing) ──▸ Shopify, Etsy, Redbubble, etc.
    │
    └──▸ Gang Sheet Processor (AI/ExtendScript) ──▸ Print-ready PNGs ──▸ Printful/fulfillment
```

---

## Environment Variables

```bash
# Shopify (storefront)
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
SHOPIFY_STOREFRONT_ACCESS_TOKEN=your-token
SHOPIFY_ADMIN_ACCESS_TOKEN=your-admin-token
SHOPIFY_WEBHOOK_SECRET=your-secret
REVALIDATION_SECRET=any-random-string

# Site
NEXT_PUBLIC_SITE_URL=https://syntaxpress.shop
NEXT_PUBLIC_SITE_NAME=SyntaxPress

# Supabase (admin dashboard — optional)
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

---

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server (localhost:3000)
npm run build        # Production build
npm test             # Run all tests
npm run test:watch   # Watch mode
npm run test:coverage # Coverage report
npm run type-check   # TypeScript check without build
npm run lint         # ESLint
```

---

## Database Setup

Run migrations in order in the Supabase SQL Editor:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_bootstrap_owner.sql`
3. `supabase/migrations/003_run_system.sql`

First user to sign up via Supabase Auth is auto-promoted to owner.

---

## Phase 0 — DDD Design Artifacts

Phase 0 (Planning & DDD) is complete. All design decisions flow from these documents — read them before writing any schema, service, or component code.

| Document | What it contains |
|----------|-----------------|
| `design/kano.md` | Feature classification (Must-be / One-dimensional / Attractive) and v1 scope decisions |
| `design/task-flow.md` | 14 system-level flows across storefront and admin pipeline |
| `design/user-flow.md` | 3 personas, annotated UX flows, 12 domain policies |
| `design/event-storm.md` | 32 domain events, 8 resolved hotspots, bounded context candidates |
| `design/bounded-contexts.md` | **Canonical domain model** — 8 contexts, aggregate roots, invariants, table schemas |
| `design/glossary.md` | Ubiquitous language — every term used in code is defined here |
| `docs/saleor-migration-analysis.md` | Analysis of migrating from Shopify to Saleor (Phase 2 path) |

**Domain vocabulary:** Run, Design, PlatformCopy, PlatformExport, SourceFile, CopyTemplate, PrintfulVariantMap. Never use synonyms — see `design/glossary.md`.

**SDLC:** This project follows the ecommerce SDLC at `/workbench/project-types/ecommerce/project.json`. Phase 0 approved 2026-06-10. Currently in Phase 1 (Scaffold).

---

## Reference Documents

All planning, strategy, and design documents are in `docs/`:

| Document | Purpose |
|----------|---------|
| `docs/Project_Summary_and_Onboarding.md` | Original project overview and two-track strategy |
| `docs/SyntaxPress_Marketing_Command_Center.md` | 9-sector marketing strategy with 7-phase build plan |
| `docs/SyntaxPress_Staging_Dashboard_Design.md` | 5-step wizard UI spec, template system, asset engine |
| `docs/SyntaxPress_Run_System_Addendum.md` | Run/batch system, data model, import flow |
| `docs/SyntaxPress_Porters_Value_Chain.md` | Business analysis — 5 primary activities, weaknesses, fixes |
| `docs/etsy-printful-next-shopify.md` | Platform integration research |
| `docs/Saleor_Enterprise_Architecture.md` | Phase 2 enterprise stack architecture |
| `docs/marketingStrategy.md` | Original marketing strategy notes |
| `docs/pinterestStrategy.md` | Pinterest-first traffic strategy |
| `docs/pinterestApi.md` | Pinterest API research |
| `docs/offlineMarketingStrategy.md` | Craft fair and local marketing plan |
| `docs/designChecklistandTodos.md` | Design production checklist |
| `docs/designToolLandscape.md` | Design tool comparison (Canva, Photoshop, etc.) |
| `docs/addPayment-toTechStack.md` | Payment integration research |
| `docs/POD_Design_Batch_Worksheet-TEMPLATE.xlsx` | Batch worksheet template (30-design first batch) |

---

## Current Status

### Built
- Next.js storefront (home, products, collections, cart, about, 404)
- Shopify Storefront API integration (products, cart, checkout)
- Supabase auth + admin dashboard shell (login, dashboard, designs list)
- Repository layer (AdminUser, Design, PlatformListing, DesignExport, Run, RunDesign)
- Service layer (AuthService, DesignService, RunService, TemplateEngine, ImportPipeline)
- Database schema with RLS (3 migrations)
- Test suite (6 test files, 60+ cases)
- Deployed on Vercel

### Next to Build
- Run pages (`/admin/runs`, `/admin/runs/new`, `/admin/runs/[id]`)
- 5-step wizard UI (intake, assets, copy, stage, verify)
- Bulk import interface (spreadsheet + ZIP upload)
- Template management settings page
- Export spec configuration page
- Image processing pipeline (Sharp-based TIFF → PNG/JPG)
- Adobe Illustrator gang sheet processor integration

### Future Phases
- Social media pipeline (Pinterest API v5, unified social API)
- Klaviyo email marketing integration
- Analytics hub (cross-channel attribution)
- SEO engine (structured data, rich pins, search console)
- Offline bridge (craft fair inventory, QR codes)
- Phase 2: Saleor enterprise stack migration
