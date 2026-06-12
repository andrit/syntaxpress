# Onboarding — Claude Code

## Quick Start

You are working on **SyntaxPress**, a print-on-demand ecommerce project. Start by reading `CLAUDE.md` at the project root — it contains the full architecture, domain concepts, design principles, current status, and what's next to build.

```bash
# Read the project context first
cat CLAUDE.md
```

---

## Repository Layout

### Code (the Next.js application)

```
syntaxpress/          ← The application root. Run npm commands here.
├── src/              ← All source code
├── supabase/         ← Database migrations (run in Supabase SQL Editor)
├── __tests__/        ← Test suite (Vitest)
├── package.json      ← Dependencies and scripts
└── .env.example      ← Environment variable template
```

### Documentation (reference materials)

```
docs/                 ← All planning, strategy, and design documents
```

Everything in `docs/` is context, not code. Read it when you need to understand *why* something was built a certain way or *what* comes next.

---

## Documents — What to Read When

### Before writing any code

| Read this | When you need to understand |
|-----------|----------------------------|
| `CLAUDE.md` | Everything — architecture, stack, conventions, status, what's next |

### Before working on the admin dashboard

| Read this | When you need to understand |
|-----------|----------------------------|
| `docs/SyntaxPress_Staging_Dashboard_Design.md` | The 5-step wizard UI, template system, asset engine, copy generation |
| `docs/SyntaxPress_Run_System_Addendum.md` | Run/batch system, run dashboard, sequential processing, data model |

### Before working on marketing features

| Read this | When you need to understand |
|-----------|----------------------------|
| `docs/SyntaxPress_Marketing_Command_Center.md` | 9 marketing sectors, 7-phase build plan, API availability per platform |
| `docs/pinterestStrategy.md` | Pinterest-first traffic strategy |
| `docs/pinterestApi.md` | Pinterest API v5 capabilities and auth flow |
| `docs/marketingStrategy.md` | Overall marketing strategy notes |
| `docs/offlineMarketingStrategy.md` | Craft fair and local marketing |

### Before working on the Saleor enterprise stack (Phase 2)

| Read this | When you need to understand |
|-----------|----------------------------|
| `docs/Saleor_Enterprise_Architecture.md` | Self-hosted Saleor + Docker + Terraform architecture |
| `docs/addPayment-toTechStack.md` | Payment integration research (Stripe, etc.) |

### Business context

| Read this | When you need to understand |
|-----------|----------------------------|
| `docs/Project_Summary_and_Onboarding.md` | Original project overview, two-track strategy, first batch plan |
| `docs/SyntaxPress_Porters_Value_Chain.md` | Business analysis — weaknesses, feedback loops, actionable fixes |
| `docs/etsy-printful-next-shopify.md` | Platform integration research |
| `docs/designChecklistandTodos.md` | Design production checklist |
| `docs/designToolLandscape.md` | Design tool comparison |

### Spreadsheet

| File | Purpose |
|------|---------|
| `docs/POD_Design_Batch_Worksheet-TEMPLATE.xlsx` | The batch worksheet template — this is the format the bulk import feature parses |

---

## Development Workflow

### Running the app

```bash
npm install
npm run dev              # Storefront at localhost:3000
                         # Admin at localhost:3000/admin (needs Supabase)
```

### Running tests

```bash
npm test                 # All tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report
```

### Code conventions

Read the "Design Principles" section in `CLAUDE.md`. The short version:

- **Modular**: one concern per file, clean module boundaries
- **DRY**: shared patterns in base classes and utilities
- **SOLID**: repositories for data, services for logic, validators for input, dependency injection for testability
- **TDD**: write tests alongside code, run `npm test` before committing
- **Fail gracefully**: missing config shows helpful messages, doesn't crash

### File naming

- Repositories: `{entity}.repository.ts`
- Services: `{entity}.service.ts`
- Validators: `schemas.ts` (centralized Zod schemas)
- Tests: `__tests__/` mirroring `src/` structure, `*.test.ts`

### Adding a new entity

1. Add table definition to a new migration in `supabase/migrations/`
2. Add types to `src/types/database.ts`
3. Create repository in `src/lib/admin/repositories/`
4. Export from `repositories/index.ts` (both re-export AND local import for factory)
5. Create service in `src/lib/admin/services/`
6. Add Zod schemas to `validators/schemas.ts`
7. Wire into `createRepositories()` and `createServices()`
8. Write tests in `__tests__/`

### Important: Repository barrel exports

The `repositories/index.ts` file has both re-exports (for downstream consumers) AND local imports (for the `createRepositories` factory). This is because `export { X } from './module'` does NOT create a local binding — you need a separate `import { X } from './module'` for use within the same file. If you add a new repository, add it in both places.

---

## What's Built vs. What's Next

### Built (working now)

- Customer-facing storefront (all pages, Shopify integration, cart)
- Admin dashboard shell (auth, login, dashboard overview, designs list)
- Full data layer (repositories, services, validators, migrations)
- Import pipeline (spreadsheet parser, file matcher, template engine)
- Test suite (60+ test cases)
- Deployed on Vercel

### Next to Build (priority order)

1. **Run pages** — `/admin/runs`, `/admin/runs/new`, `/admin/runs/[id]`
2. **5-step wizard UI** — the core staging workflow per design
3. **Bulk import interface** — spreadsheet + ZIP upload with match preview
4. **Template management** — CRUD for listing copy templates
5. **Image processing** — Sharp-based TIFF → platform PNGs
6. **Gang sheet processor integration** — ExtendScript project (external, to be added)

### Future phases

See the "Phased Build Plan" in `docs/SyntaxPress_Marketing_Command_Center.md` for Phases 2-7 (social media, email, analytics, SEO, offline, paid ads).

---

## Environment Setup

Copy `.env.example` to `.env.local`. The storefront works with just Shopify vars (or no vars at all — it renders with empty product states). The admin dashboard needs Supabase vars. See `CLAUDE.md` for the full variable list and where to find each value.
