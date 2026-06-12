# Glossary — SyntaxPress

**Phase 0 artifact. Last reviewed: 2026-06-10**

The ubiquitous language for SyntaxPress. Every term here is the single, canonical name for its concept — in code, docs, comments, and conversation. If you find yourself reaching for a synonym, check this document first and use the term defined here.

---

## Roles

### Admin
The owner and sole operator of the SyntaxPress admin pipeline. There is only one admin in v1 (Andrew). In code, "admin" refers to any authenticated Supabase session. Do not call this role "user", "operator", or "owner" in code.
- **DB context:** `auth.users` (Supabase-managed)
- **In code:** `admin` (session context), never `user` or `owner`

### Customer
A person browsing or purchasing from the public storefront. Customers have no accounts in our system — cart state is anonymous via Shopify `cartId`. Do not call customers "users", "buyers", or "shoppers" in code.
- **In code:** `customer` (in comments and variable names when needed)

---

## Aggregate Roots

### Run
A named batch of designs processed together in the admin pipeline. The unit of work. An Admin creates a Run, populates it with Designs, and marks it complete when all Designs are staged.
- **Status lifecycle:** `draft` → `in_progress` → `complete`
- **Owned by:** Run Management context
- **DB table:** `runs`
- **TypeScript type:** `Run`
- **API route:** `/api/runs`
- ⚠️ NOT called "batch", "job", "project", or "collection" anywhere in the codebase

### Design
A single typography-based artwork being processed through the admin pipeline. A Design moves through the 5-step wizard from raw metadata to fully staged platform exports. Do not confuse with the visual artwork file itself — the artwork is the `SourceFile`; the `Design` is the domain entity that tracks the full pipeline state.
- **Status lifecycle:** `intake` → `assets` → `copy` → `stage` → `complete` | `discarded`
- **Owned by:** Design Pipeline context
- **DB table:** `designs`
- **TypeScript type:** `Design`
- **API route:** `/api/designs`
- ⚠️ NOT called "product", "item", "artwork", or "asset" in code (those words have specific meanings — see below)

### CopyTemplate
A reusable listing copy structure with `{{placeholder}}` syntax. Applying a CopyTemplate generates a new `PlatformCopy` for a Design — it does not modify the template. Templates are scoped to a niche and/or platform.
- **Owned by:** Template Library context
- **DB table:** `copy_templates`
- **TypeScript type:** `CopyTemplate`
- **API route:** `/api/copy-templates`
- ⚠️ NOT called "template" alone in code — always `CopyTemplate` to avoid collision with other template concepts (HTML templates, email templates, etc.)

### PrintfulVariantMap
A lookup record mapping a product type + size + color combination to a Printful variant ID. Required for the Shopify publish flow to create fulfillment-routed variants. Seeded from Printful catalog data, not created by end users.
- **Owned by:** Platform Integration context
- **DB table:** `printful_variant_maps`
- **TypeScript type:** `PrintfulVariantMap`
- **API route:** `/api/variant-maps` (admin-only read/seed endpoint)

---

## Entities

### PlatformCopy
The finalized listing copy for a specific Design on a specific Platform. Contains listing title, description, and tags. Belongs to a Design — no lifecycle outside of it. One PlatformCopy per Design per Platform.
- **Owned by:** Design Pipeline context (entity inside Design aggregate)
- **DB table:** `platform_copies`
- **TypeScript type:** `PlatformCopy`
- ⚠️ NOT called "listing", "content", or "copy" alone in code

### PlatformExport
A generated export artifact (ZIP archive or PNG file) for a specific Design on a specific Platform. Stored in Supabase Storage. Created at the Stage step; served as a signed download URL.
- **Owned by:** Design Pipeline context (entity inside Design aggregate)
- **DB table:** `platform_exports`
- **TypeScript type:** `PlatformExport`
- ⚠️ NOT called "download", "file", "artifact", or "package" in code

---

## Value Objects

### SourceFile
The original artwork file uploaded by the Admin. May be TIFF, PNG, or JPG. Stored in Supabase Storage. Carries its format, original pixel dimensions, and file size. The SourceFile is the input to the asset processing pipeline — it is not delivered to any platform directly.
- **Stored as:** JSONB in `designs.source_file`
- **TypeScript type:** `SourceFile`
- ⚠️ NOT called "original", "master", or "upload" in code

### ProcessedAssets
The set of platform-specific PNG files produced by Sharp from the SourceFile. Stored as paths in Supabase Storage. Keyed by Platform. The `assetStatus` field on Design tracks whether processing has completed.
- **Stored as:** JSONB in `designs.processed_assets`
- **TypeScript type:** `ProcessedAssets`

### QualityFlags
Warnings attached to a Design when the SourceFile dimensions fall below the minimum required for one or more platforms. Two severity levels: `error` (below Printful minimum) and `warn` (below a higher-spec platform but above Printful). Does not block processing — surfaces as warnings in the wizard.
- **Stored as:** JSONB in `designs.quality_flags`
- **TypeScript type:** `QualityFlags`

---

## Enums

### DesignStatus
The lifecycle stage of a Design through the wizard.

| Value | Meaning |
|-------|---------|
| `intake` | Metadata entered; wizard step 1 complete |
| `assets` | Source file uploaded; processing started or complete |
| `copy` | Platform copy generated and saved |
| `stage` | Export packages generated |
| `complete` | Admin has verified and marked done |
| `discarded` | Admin has discarded — read-only, excluded from run progress |

### AssetStatus
The Sharp processing state of a Design's source file.

| Value | Meaning |
|-------|---------|
| `none` | No source file uploaded yet |
| `processing` | Sharp pipeline running |
| `processed` | All platform PNGs generated successfully |
| `error` | Processing failed — retry available |

### WizardStep
The furthest step the Admin has reached in the 5-step wizard for a given Design. Determines which steps are accessible.

| Value | Maps to UI |
|-------|-----------|
| `intake` | Step 1 — Design metadata |
| `assets` | Step 2 — Source file upload |
| `copy` | Step 3 — Listing copy |
| `stage` | Step 4 — Platform export |
| `verify` | Step 5 — Final review |

### Platform
A POD marketplace where SyntaxPress products are listed.

| Value | Marketplace | Accepts TIFF direct upload |
|-------|------------|---------------------------|
| `printful` | Printful | No — PNG/JPG only |
| `printify` | Printify | No — PNG/JPG only |
| `redbubble` | Redbubble | Yes |
| `teepublic` | TeePublic | No — PNG/JPG only |
| `society6` | Society6 | Yes |
| `zazzle` | Zazzle | Yes |

⚠️ "Platform" in SyntaxPress always means a POD marketplace. Do not use "platform" to mean the Next.js framework or the Vercel hosting platform — use "framework" or "host" in those contexts.

---

## Key Processes

### Wizard
The 5-step admin UI for processing a single Design through the pipeline: Intake → Assets → Copy → Stage → Verify. Each step is a distinct route segment under `/admin/runs/[id]/designs/[designId]/`.
- ⚠️ NOT called "flow", "pipeline UI", or "form" in code or comments

### Asset Processing
The Sharp-based server-side pipeline that converts a SourceFile into per-platform PNGs. Runs as a Supabase Edge Function. Triggered by `SourceFileUploaded`. Completes by writing `ProcessedAssets` to the Design record and emitting `AssetProcessingCompleted`.
- ⚠️ NOT called "image processing", "conversion", or "resizing" in code — always "asset processing"

### Export Package
A ZIP archive containing all platform-specific PNGs and finalized listing copy for a single Design on a single Platform. Generated on-demand at the Stage step and stored in Supabase Storage. Downloaded by the Admin for manual upload to the marketplace.
- ⚠️ "Export" means the admin action of generating/downloading this package. "Export Package" is the artifact. Do not use "export" to mean publishing to Shopify — that is "publish".

### Publish
The act of creating a live Shopify product from a completed Design via the Shopify Admin API. Distinct from generating an Export Package. Only Shopify supports direct publish in v1 — all other platforms require manual upload of the Export Package.
- ⚠️ "Publish" means Shopify API product creation only. Do not use "publish" for export package generation or manual marketplace upload.

### Bulk Import
The process of creating multiple Design records simultaneously from a spreadsheet (`.xlsx`) and a ZIP of source files. Produces a summary of created, failed, and unmatched rows. Does not directly ingest source files — it creates Design records and queues Asset Processing for each matched file.

### Niche
A themed category that groups designs by audience or interest (e.g. "camping", "coffee", "nurse humor"). Used in CopyTemplates and Design metadata. Not a formal DB table — a free-text string field on Design and CopyTemplate.
- ⚠️ NOT called "category", "theme", "tag", or "genre" in code

### Gang Sheet
A multi-design layout file (typically Adobe Illustrator) used for DTF (direct-to-film) or sublimation printing. Processed by an external ExtendScript tool, not by the admin pipeline. Out of scope for v1. Referenced in the CLAUDE.md integration notes for context — do not model it in Phase 2 schema.

---

## External Services

### Shopify
The ecommerce platform managing the SyntaxPress storefront, product catalog, cart, checkout, and orders. Two API surfaces used:
- **Storefront API** (GraphQL) — used by the Next.js storefront for product pages and cart
- **Admin API** (REST) — used by Platform Integration for product publish

### Printful
The print-on-demand fulfillment partner. Receives orders from Shopify via webhook and handles production and shipping. SyntaxPress does not call the Printful API directly in v1 (except for variant ID lookup during setup). Printful syncs products to Shopify via their native integration.

### Supabase
Provides Postgres (project database), Auth (admin sessions + RLS), and Storage (source files, processed PNGs, export ZIPs). Also hosts the Edge Function that runs the Sharp asset processing pipeline.

### Sharp
The Node.js image processing library. Runs inside the Supabase Edge Function. Converts SourceFiles to per-platform PNGs according to `PLATFORM_MINIMUMS` config. Never called directly from Next.js API routes.

---

## Disputed / Ambiguous Terms

### "Export" ⚠️ OVERLOADED — use qualified form
In everyday conversation "export" is used loosely to mean several different things. In code, always use the qualified form:

| Context | Correct term |
|---------|-------------|
| Generating the per-platform ZIP | **Export Package generation** |
| The ZIP file itself | **Export Package** (`PlatformExport` in DB) |
| Downloading the ZIP | **Download** |
| Pushing a product to Shopify | **Publish** |
| Exporting a design run summary | **Run export** (future feature, not in v1) |

### "Design" ⚠️ AMBIGUOUS — context matters
"Design" is used in two senses:

| Context | Meaning |
|---------|---------|
| Business conversation | The visual artwork (the typography saying on a product) |
| Code / DB | The domain entity (`Design`) tracking the full pipeline state for one artwork |

Both usages are correct in their context. In code, `Design` always means the domain entity. When referring to the artwork file itself in code, use `SourceFile`.

### "Product" ⚠️ CONTEXT-SENSITIVE
"Product" means different things to different systems:

| Context | Meaning |
|---------|---------|
| Shopify | A Shopify product listing (what customers see and buy) |
| Printful | A Printful product template (the base garment type, e.g. Bella+Canvas 3001) |
| Business conversation | Either of the above, or the finished physical item |

In our codebase: never use `product` as a variable name or type without a namespace prefix. Use `shopifyProduct`, `printfulProduct`, or `printfulTemplate` to be explicit.

---

## Per-Layer Naming Conventions

| Layer | Convention | Example |
|-------|-----------|---------|
| Database columns | `snake_case` | `design_id`, `asset_status`, `shopify_product_id` |
| Database tables | `snake_case`, plural | `designs`, `platform_copies`, `runs` |
| TypeScript types | `PascalCase` | `Design`, `PlatformCopy`, `SourceFile` |
| Zod schemas | `PascalCase` + `Schema` suffix | `DesignSchema`, `CreateRunSchema` |
| Service functions | `camelCase` verb + noun | `createRun()`, `processSourceFile()`, `generateCopy()` |
| API routes | `kebab-case` noun | `/api/designs`, `/api/copy-templates`, `/api/runs` |
| Domain events | past tense, dot-namespaced | `design.asset_processing.completed`, `run.completed` |
| React components | `PascalCase` matching domain term | `DesignWizard`, `PlatformCopyEditor`, `RunDetailPage` |
| React hooks | `use` prefix + domain term | `useDesign()`, `useRunProgress()` |
| Supabase Storage paths | `[entity]/[id]/[purpose]/[filename]` | `designs/abc123/source/artwork.tiff`, `designs/abc123/exports/printful/export.zip` |

---

## Synonym Drift — Do Not Use

| Banned term | Use instead | Reason |
|-------------|-------------|--------|
| `batch` | `Run` | "Batch" is ambiguous; "Run" is the canonical domain term |
| `product` (unqualified) | `shopifyProduct` or `printfulTemplate` | Too ambiguous across systems |
| `artwork` | `SourceFile` (in code), `design` (in conversation) | Artwork is informal; SourceFile is precise in code |
| `asset` (unqualified) | `SourceFile` (input) or `ProcessedAssets` (output) | "Asset" is used for both raw and processed files — always qualify |
| `listing` | `PlatformCopy` | The domain term is PlatformCopy; listing is Etsy/Shopify jargon |
| `template` (alone) | `CopyTemplate` | Too generic; other template concepts exist |
| `upload` (as noun) | `SourceFile` | The upload is the act; the SourceFile is the result |
| `user` | `admin` or `customer` | There is no generic "user" — always specify the role |
| `tier` / `plan` | n/a in v1 | SyntaxPress has no subscription tiers in v1 — do not model billing |
