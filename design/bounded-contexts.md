# Bounded Contexts — SyntaxPress

**Phase 0 artifact. Last reviewed: 2026-06-10**

Derived from `design/event-storm.md`. Combines context definition, aggregate design, and domain event modelling into a single reference document. Phase 2 schema must match this exactly — any deviation from the aggregate boundaries or invariants defined here is a design decision that must be explicitly approved.

---

## Core Domain

**Design Pipeline** — the competitive moat.

The 5-step wizard (intake → assets → copy → stage → verify) is the entire reason this admin app exists. No other tool does multi-platform POD staging — source file processing, per-platform copy generation, and export packaging — in a single workflow tuned to this specific business. Everything else (storefront, auth, import, run management) is in service of this.

Invest the most engineering care here. Invariants must be enforced in code, not just by UI flow. State transitions must be validated server-side.

---

## Context Map

---

### 1. Storefront — SUPPORTING

**What it is:** The Next.js integration layer over Shopify. We render product pages and manage the cart UI. Shopify owns all product data, cart state, checkout, and order records.

**Owns:** nothing persistently — no tables. Cart state lives in `localStorage` (Shopify `cartId`).

**Commands it handles:** `AddToCart`, `RemoveFromCart`, `RevalidateCache`

**Events it produces:** `CartCreated`, `CartLineAdded`, `CartLineRemoved`, `ProductCacheInvalidated`

**Does NOT own:** product data (Shopify), cart state server-side (Shopify), order records (Shopify), payment processing (Shopify Payments)

**Maps to:** `src/app/(storefront)/`, `src/lib/shopify.ts`, `src/app/api/revalidate/`

**Relationship to Shopify:** Conformist — we call their Storefront API (GraphQL) and render what they give us. We have no say in their data model.

**Invariants:**
- Cache revalidation must verify Shopify HMAC signature before calling `revalidatePath()`
- Cart `cartId` must be persisted to localStorage immediately after `cartCreate` — never assume the cart exists without checking

---

### 2. Fulfillment — GENERIC *(observed, not owned)*

**What it is:** The Shopify → Printful fulfillment pipeline. Orders placed on the storefront flow through Shopify webhooks to Printful, which handles production and shipping. We observe this pipeline but own none of it.

**Owns:** nothing — no tables, no commands, no service code for v1.

**Events it produces:** none from our system. We receive `OrderPlaced`, `PrintfulOrderFailed`, `TrackingNumberReceived` as external notifications only.

**Does NOT own:** order state, shipping labels, production queue, customer communication

**Maps to:** nowhere in v1 codebase — fulfillment is fully external

**Relationship to Shopify + Printful:** Conformist on both sides — they own the entire pipeline.

**Note (H-07):** If order visibility in the admin dashboard is ever needed, it requires fetching from the Shopify Admin API. This would become a separate `Order Intelligence` context in a future phase, not an extension of this one.

---

### 3. Admin Identity — GENERIC

**What it is:** Supabase Auth manages admin session state. Our system reads the session claim (user ID, email, role) and enforces route-level access. We do not model users beyond what Supabase provides.

**Owns:** nothing persistently beyond the Supabase `auth.users` table (managed by Supabase).

**Commands it handles:** `Login`, `Logout`

**Events it produces:** `AdminSessionStarted`, `AdminSessionExpired`

**Does NOT own:** password storage, token management, MFA — all Supabase

**Maps to:** `src/lib/supabase/`, `src/middleware.ts`

**Relationship to Supabase Auth:** Conformist — we read session claims via `supabase.auth.getUser()` and use the `user.id` as the foreign key on all admin-owned records.

**Invariants:**
- Every admin API route must call `supabase.auth.getUser()` before reading or writing any data — no session = 401
- RLS policies on all Supabase tables enforce ownership at the database level as a second layer

---

### 4. Run Management — SUPPORTING

**What it is:** Groups designs into processing batches. A Run is the unit of work — the admin creates a Run, populates it with designs (individually or via bulk import), and marks it complete when all designs are staged.

**Aggregate root:** `Run`

**Owns:** `Run`

**Commands it handles:** `CreateRun`, `AddDesignToRun`, `CompleteRun`

**Events it produces:** `RunCreated`, `RunDesignAdded`, `RunCompleted`

**Does NOT own:** Design state (Design Pipeline owns it), import logic (Bulk Import), authentication (Admin Identity)

**Maps to:** `src/lib/runs/`, `src/app/api/runs/`, `src/app/admin/runs/`

**Relationship to Design Pipeline:** Customer/Supplier — Run Management is the customer. It references Design IDs but reads Design status from Design Pipeline to compute run completion. It never writes Design state directly.

#### Run Aggregate

```
Run
├── id                  (aggregate root ID)
├── name                string, unique per admin
├── notes               string?, optional
├── status              RunStatus
├── designIds           string[]  (references, not owned — Design Pipeline owns Designs)
├── createdAt           timestamp
└── updatedAt           timestamp
```

**RunStatus enum:** `draft` | `in_progress` | `complete`

**Invariants:**
```
assertCanComplete(run, designs):
  All designs referenced by run must be in status 'complete' or 'discarded'
  → throws DomainError if any design is in any other status

assertRunIsEditable(run):
  Run must be in status 'draft' or 'in_progress' to add designs or edit metadata
  → throws DomainError if status is 'complete'

assertRunNameUnique(name, existingRuns):
  No two runs may share the same name
  → throws DomainError on duplicate
```

**Tables:**
```sql
runs (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  notes       TEXT,
  status      TEXT NOT NULL DEFAULT 'draft',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
)

run_designs (
  run_id      TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  design_id   TEXT NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
  added_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (run_id, design_id)
)
```

---

### 5. Design Pipeline — CORE DOMAIN

**What it is:** The 5-step wizard that takes a design from raw metadata + source file to fully staged, platform-ready export packages. This is the entire value proposition of the admin app.

**Aggregate root:** `Design`

**Owns:** `Design`, `PlatformCopy`, `PlatformExport`

**Commands it handles:** `SaveDesignIntake`, `UploadSourceFile`, `ProcessSourceFile`, `GenerateCopy`, `SaveCopy`, `GenerateExportPackage`, `MarkDesignComplete`, `DiscardDesign`

**Events it produces:** `DesignIntakeCompleted`, `SourceFileUploaded`, `SourceFileDimensionsWarned`, `AssetProcessingStarted`, `AssetProcessingCompleted`, `AssetProcessingFailed`, `CopyGenerated`, `UnfilledPlaceholderDetected`, `CopyFinalized`, `ExportPackageGenerated`, `DesignMarkedComplete`, `DesignDiscarded`

**Does NOT own:** Run membership (Run Management), Shopify product state (Platform Integration), import orchestration (Bulk Import), template definitions (Template Library — see note below)

**Maps to:** `src/lib/designs/`, `src/lib/image-processing/`, `src/app/api/designs/`, `src/app/admin/runs/[id]/designs/[designId]/`

**Relationship to Platform Integration:** Customer/Supplier — Design Pipeline is the supplier. Platform Integration reads `processed_assets` and `platform_copies` from Design to perform publish. It writes back `shopify_product_id` via a dedicated Design Pipeline service method (not a direct table write from outside the context).

#### Design Aggregate

```
Design (aggregate root)
├── id                    string
├── runId                 string (FK to runs — Run Management reference)
├── title                 string
├── niche                 string
├── description           string
├── tags                  string[]
├── status                DesignStatus
├── wizardStep            WizardStep      (tracks furthest completed step)
├── sourceFile            SourceFile?     (value object — JSONB)
├── assetStatus           AssetStatus
├── qualityFlags          QualityFlags    (value object — JSONB)
├── processedAssets       ProcessedAssets (value object — JSONB)
├── shopifyProductId      string?         (null until published — H-06)
├── createdAt             timestamp
└── updatedAt             timestamp

PlatformCopy (entity — owned by Design)
├── id
├── designId              FK → designs
├── platform              Platform enum
├── listingTitle          string
├── listingDescription    string
├── tags                  string[]
├── hasUnfilledPlaceholders boolean
└── savedAt               timestamp

PlatformExport (entity — owned by Design)
├── id
├── designId              FK → designs
├── platform              Platform enum
├── storagePath           string          (Supabase Storage path to ZIP or PNG)
├── exportType            'zip' | 'png'
├── generatedAt           timestamp
└── downloadCount         integer default 0
```

**Enum definitions:**

```
DesignStatus:   'intake' | 'assets' | 'copy' | 'stage' | 'complete' | 'discarded'

WizardStep:     'intake' | 'assets' | 'copy' | 'stage' | 'verify'
                (furthest step reached — determines which steps are accessible)

AssetStatus:    'none' | 'processing' | 'processed' | 'error'

Platform:       'printful' | 'printify' | 'redbubble' | 'teepublic' | 'society6' | 'zazzle'
```

**Value object schemas (stored as JSONB):**

```
SourceFile {
  storagePath:        string    (Supabase Storage path)
  format:             'tiff' | 'png' | 'jpg'
  originalWidth:      number    (pixels)
  originalHeight:     number    (pixels)
  fileSizeBytes:      number
  uploadedAt:         timestamp
}

QualityFlags {
  dimensionWarning:   boolean
  platformsBelow:     Platform[]   (platforms whose minimum this file doesn't meet)
  warningMessage:     string?
}

ProcessedAssets {
  status:             AssetStatus
  paths: {
    [platform: Platform]: {
      mainPng:        string    (Supabase Storage path)
      detailPng:      string?   (for platforms that require a second image)
    }
  }
  processedAt:        timestamp?
  errorMessage:       string?
}
```

**Invariants:**
```
assertCanEnterStage(design):
  design.assetStatus must be 'processed'
  → throws DomainError('Assets are still processing — Stage step is unavailable')

assertCanMarkComplete(design):
  design.assetStatus must not be 'error'
  design.wizardStep must be 'verify' (all prior steps must have been reached)
  → throws DomainError with specific reason if either condition fails

assertCanDiscard(design):
  design.status must not be 'complete'
  → throws DomainError('A completed design cannot be discarded')

assertSourceFileDimensions(sourceFile, platforms):
  For each platform in platforms: check sourceFile dimensions against PLATFORM_MINIMUMS[platform]
  → returns QualityFlags (does not throw — flags are warnings, not blockers)

assertCopyHasNoEmptyPlatforms(platformCopies, selectedPlatforms):
  Every platform in selectedPlatforms must have a PlatformCopy record with non-empty listingTitle
  → throws DomainError for any platform with completely empty copy
  (unfilled {{placeholders}} are warnings, not errors — see policy)
```

**Platform dimension minimums (config — not hardcoded):**
```
PLATFORM_MINIMUMS = {
  printful:    { width: 4500, height: 5400 },   // main print area
  printify:    { width: 4500, height: 5400 },
  redbubble:   { width: 7632, height: 6480 },
  teepublic:   { width: 4200, height: 4800 },
  society6:    { width: 8100, height: 8100 },   // approx — verify before Phase 3
  zazzle:      { width: 3000, height: 3000 },
}
```
*(These must be maintained as app config, not hardcoded in the Sharp pipeline — H-04)*

**Tables:**
```sql
designs (
  id                    TEXT PRIMARY KEY,
  run_id                TEXT NOT NULL REFERENCES runs(id),
  title                 TEXT NOT NULL,
  niche                 TEXT NOT NULL DEFAULT '',
  description           TEXT NOT NULL DEFAULT '',
  tags                  TEXT[] NOT NULL DEFAULT '{}',
  status                TEXT NOT NULL DEFAULT 'intake',
  wizard_step           TEXT NOT NULL DEFAULT 'intake',
  source_file           JSONB,                          -- SourceFile value object
  asset_status          TEXT NOT NULL DEFAULT 'none',
  quality_flags         JSONB NOT NULL DEFAULT '{}',    -- QualityFlags value object
  processed_assets      JSONB NOT NULL DEFAULT '{}',    -- ProcessedAssets value object
  shopify_product_id    TEXT,                           -- null until published (H-06)
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
)

CREATE INDEX ON designs (run_id);
CREATE INDEX ON designs (status);

platform_copies (
  id                        TEXT PRIMARY KEY,
  design_id                 TEXT NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
  platform                  TEXT NOT NULL,
  listing_title             TEXT NOT NULL DEFAULT '',
  listing_description       TEXT NOT NULL DEFAULT '',
  tags                      TEXT[] NOT NULL DEFAULT '{}',
  has_unfilled_placeholders BOOLEAN NOT NULL DEFAULT false,
  saved_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (design_id, platform)
)

CREATE INDEX ON platform_copies (design_id);

platform_exports (
  id              TEXT PRIMARY KEY,
  design_id       TEXT NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
  platform        TEXT NOT NULL,
  storage_path    TEXT NOT NULL,
  export_type     TEXT NOT NULL DEFAULT 'zip',
  generated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  download_count  INTEGER NOT NULL DEFAULT 0,
  UNIQUE (design_id, platform, export_type)
)

CREATE INDEX ON platform_exports (design_id);
```

---

### 6. Platform Integration — SUPPORTING

**What it is:** Owns the Shopify Admin API publish flow and the ISR revalidation webhook. Translates our internal Design model into Shopify's product schema. Manages the Printful variant mapping table — the lookup needed to create Shopify variants that route orders to Printful correctly.

**Aggregate root:** `PrintfulVariantMap` (the only persistent state this context owns)

**Owns:** `PrintfulVariantMap`

**Commands it handles:** `PublishToShopify`, `RevalidateCache`

**Events it produces:** `DesignPublishedToShopify`, `ShopifyPublishFailed`, `ShopifyDuplicateDetected`, `ProductCacheInvalidated`

**Does NOT own:** Design state (Design Pipeline), product data in Shopify (Shopify owns it), fulfillment routing (Printful/Shopify)

**Maps to:** `src/lib/platform/`, `src/app/api/platform/publish/`, `src/app/api/revalidate/`

**Relationship to Design Pipeline:** Customer/Supplier — reads processed assets and finalized copy from Design Pipeline. Writes `shopify_product_id` back to Design via a Design Pipeline service method (does not write the `designs` table directly).

**Relationship to Shopify Admin API:** Anti-Corruption Layer (ACL) — we translate our `Design` + `PlatformCopy` model into Shopify's `ProductInput` schema. Shopify's model (variants, options, metafields) does not leak into our domain model.

**Invariants:**
```
assertVariantMapComplete(productType, selectedVariants):
  Every size × color combination in selectedVariants must have a matching PrintfulVariantMap entry
  → returns list of unmapped combinations (warning at publish time, not hard block)
  → if ANY combination is unmapped, surface a clear warning before publish proceeds

assertNotAlreadyPublished(design):
  design.shopifyProductId must be null
  → if non-null, emit ShopifyDuplicateDetected; show admin the existing product link
  → do not create a duplicate
```

**PrintfulVariantMap aggregate:**
```
PrintfulVariantMap
├── id
├── productType         string    (e.g. 'bella-canvas-3001', 'gildan-18000')
├── size                string    (e.g. 'S', 'M', 'L', 'XL', '2XL')
├── color               string    (e.g. 'black', 'white', 'navy')
├── printfulVariantId   string    (Printful's internal variant ID)
├── shopifyVariantId    string?   (populated after first Shopify product creation)
└── createdAt           timestamp
```

**Tables:**
```sql
printful_variant_maps (
  id                    TEXT PRIMARY KEY,
  product_type          TEXT NOT NULL,
  size                  TEXT NOT NULL,
  color                 TEXT NOT NULL,
  printful_variant_id   TEXT NOT NULL,
  shopify_variant_id    TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_type, size, color)
)

CREATE INDEX ON printful_variant_maps (product_type);
```

*(This table seeds the variant mapping at setup time — populated from Printful API documentation or dashboard export, not from user input)*

---

### 7. Template Library — SUPPORTING

**What it is:** Stores and serves listing copy templates. Templates contain `{{placeholder}}` syntax that gets substituted with Design metadata during the Copy step of the wizard. Templates are scoped to a niche or platform variant.

**Aggregate root:** `CopyTemplate`

**Owns:** `CopyTemplate`

**Commands it handles:** `CreateTemplate`, `UpdateTemplate`, `DeleteTemplate`, `ApplyTemplate`

**Events it produces:** `CopyGenerated`, `TemplateApplied`

**Does NOT own:** Platform copy output (Design Pipeline owns `PlatformCopy`), design metadata used for substitution

**Maps to:** `src/lib/templates/`, `src/app/api/templates/`, `src/app/admin/settings/templates/`

**Note:** The `TemplateEngine` service is already built in the existing codebase. The Template Library context formalises it with a management UI (a Performance feature in `kano.md`). In Phase 2, verify that the existing `TemplateEngine` service aligns with this boundary — it should not own Design state.

```
CopyTemplate
├── id
├── name              string
├── niche             string?     (e.g. 'camping', 'coffee', 'generic')
├── platform          Platform?   (null = applies to all platforms)
├── titleTemplate     string      (with {{placeholders}})
├── descriptionTemplate string
├── tagsTemplate      string      (comma-separated with {{placeholders}})
├── createdAt         timestamp
└── updatedAt         timestamp
```

**Tables:**
```sql
copy_templates (
  id                      TEXT PRIMARY KEY,
  name                    TEXT NOT NULL,
  niche                   TEXT,
  platform                TEXT,
  title_template          TEXT NOT NULL DEFAULT '',
  description_template    TEXT NOT NULL DEFAULT '',
  tags_template           TEXT NOT NULL DEFAULT '',
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
)
```

---

### 8. Bulk Import — SUPPORTING

**What it is:** A one-shot operation that creates multiple Design records from a spreadsheet + ZIP of source files. Acts as a factory for the Design Pipeline context. Validates rows, matches filenames to spreadsheet rows, creates Design records via Design Pipeline service.

**Owns:** no persistent tables in v1 (import is stateless — results shown immediately in summary UI)

**Commands it handles:** `BulkImportDesigns`

**Events it produces:** `ImportStarted`, `ImportValidated`, `ImportRowFailed`, `DuplicateDesignDetected`, `ImportCompleted`

**Does NOT own:** Design records (Design Pipeline owns them), Run membership (Run Management)

**Maps to:** `src/lib/import/`, `src/app/api/import/`, `src/app/admin/runs/[id]/import/`

**Relationship to Design Pipeline:** Customer/Supplier — Bulk Import calls Design Pipeline's `createDesign()` service method for each matched row. It does not write the `designs` table directly.

**Invariants:**
```
assertSpreadsheetSchema(rows):
  Required columns: title, niche, description, tags, filename
  Column matching by header name (not position)
  → throw ImportValidationError with list of missing columns if any required column absent

assertNoDuplicatesInBatch(rows, existingDesignTitles):
  Warn (not block) if any row title already exists in the target run
  → emit DuplicateDesignDetected per duplicate; include in summary

assertFileSizeLimit(zipSizeBytes):
  ZIP must be under 500MB
  → throw ImportValidationError('ZIP exceeds 500MB limit — split the batch')
```

---

## Context Relationships Summary

```
Admin Identity ──[Conformist]──────────▶ All admin contexts
  (all contexts read Supabase session claims; none own auth)

Storefront ──────[Conformist]──────────▶ Shopify Storefront API
  (we render what Shopify gives us)

Fulfillment ──────[Conformist]─────────▶ Shopify + Printful
  (observed pipeline — no commands from our system in v1)

Bulk Import ─────[Customer/Supplier]───▶ Design Pipeline
  (Import creates Designs via Design Pipeline service)

Run Management ──[Customer/Supplier]───▶ Design Pipeline
  (Run reads Design status; never writes Design state)

Design Pipeline ─[Customer/Supplier]───▶ Platform Integration
  (Design Pipeline provides finalized assets + copy)

Platform Integration ─[ACL]────────────▶ Shopify Admin API
  (we translate Design → Shopify ProductInput; Shopify model doesn't leak in)

Design Pipeline ─[Customer/Supplier]───▶ Template Library
  (Copy step calls TemplateEngine.apply(); Template Library has no knowledge of Design)
```

---

## Domain Event Schemas

Key events that cross context boundaries or drive side effects require typed schemas. Published **after** transaction commits.

```typescript
// Base envelope — every event carries this
type EventEnvelope<T> = {
  id:           string       // nanoid() — idempotency key
  type:         string       // 'design.asset_processing.completed'
  occurredAt:   Date
  aggregateId:  string       // the root's ID
}

// Design Pipeline events
type DesignEvent =
  | { type: 'design.asset_processing.started';    payload: { designId: string; sourceFormat: 'tiff' | 'png' | 'jpg' } }
  | { type: 'design.asset_processing.completed';  payload: { designId: string; platforms: string[] } }
  | { type: 'design.asset_processing.failed';     payload: { designId: string; errorMessage: string } }
  | { type: 'design.source_file.dimension_warned';payload: { designId: string; platformsBelow: string[] } }
  | { type: 'design.copy.finalized';              payload: { designId: string; hasUnfilledPlaceholders: boolean } }
  | { type: 'design.marked_complete';             payload: { designId: string; runId: string } }
  | { type: 'design.discarded';                   payload: { designId: string; runId: string } }

// Platform Integration events
type PlatformEvent =
  | { type: 'design.published_to_shopify';    payload: { designId: string; shopifyProductId: string; productUrl: string } }
  | { type: 'design.shopify_publish_failed';  payload: { designId: string; errorMessage: string } }
  | { type: 'design.shopify_duplicate';       payload: { designId: string; existingShopifyProductId: string } }
  | { type: 'storefront.cache_invalidated';   payload: { productHandle: string; collectionHandles: string[] } }

// Run Management events
type RunEvent =
  | { type: 'run.created';     payload: { runId: string; name: string } }
  | { type: 'run.completed';   payload: { runId: string; designCount: number } }

// Import events
type ImportEvent =
  | { type: 'import.completed'; payload: { runId: string; created: number; failed: number; duplicates: number } }
```

**Policy:** Events that trigger side effects (asset processing, Shopify publish, cache revalidation) must use an idempotency check before executing:

```sql
-- Add to Phase 2 migrations if event-driven side effects are implemented
CREATE TABLE processed_events (
  event_id      TEXT PRIMARY KEY,
  event_type    TEXT NOT NULL,
  processed_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## Hotspot Resolutions Required Before Phase 2

These are the 8 hotspots from `event-storm.md` with their resolution decisions:

| # | Hotspot | Decision |
|---|---------|----------|
| H-01 | Sharp timeout on Vercel | **Resolved:** Use Supabase Edge Function for image processing. Next.js API route receives upload, stores to Supabase Storage, triggers Edge Function. Edge Function runs Sharp and writes `processed_assets` back to the `designs` table. Eliminates Vercel function timeout entirely. |
| H-02 | ZIP generation size limit | **Resolved:** Pre-generate ZIPs to Supabase Storage at Stage time (not on-demand per download). API route generates ZIP, uploads to Storage, returns a signed URL. `PlatformExport.storagePath` holds the path. Handles large multi-PNG packages without response size limits. |
| H-03 | Printful variant mapping | **Resolved:** Add `printful_variant_maps` table (defined above in Platform Integration). Seeded from Printful product catalog data before Phase 3 publish feature is built. |
| H-04 | Dimension thresholds | **Resolved:** Define `PLATFORM_MINIMUMS` as app config (not hardcoded in Sharp pipeline). Two-tier warning: `error` severity if below Printful minimum (4500×5400); `warn` severity if above Printful but below a higher-spec platform. |
| H-05 | Design status enum | **Resolved:** `DesignStatus` enum includes `discarded` (defined above). Discarded designs are read-only, excluded from run progress counts, but not deleted — source files and processed assets are retained. |
| H-06 | Shopify publish dedup | **Resolved:** `designs.shopify_product_id` column (nullable TEXT) stores the Shopify product ID after first publish. `assertNotAlreadyPublished` checks this field. |
| H-07 | Order visibility scope | **Resolved:** No order data in admin dashboard for v1. Shopify is the source of truth. Out of scope. |
| H-08 | Cart persistence across devices | **Resolved:** Accept the localStorage limitation for v1. No Shopify customer accounts. Document in known limitations. |
