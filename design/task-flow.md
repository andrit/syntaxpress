# Task Flow — SyntaxPress

**Phase 0 artifact. Last reviewed: 2026-06-10**

Derived from `design/kano.md`. Covers all Must-be features and key Performance/Attractive features in v1 scope. Storefront flows delegate heavily to Shopify and Printful; admin pipeline flows are custom-built.

---

## Flows

### TF-01: Browse products by collection

**Trigger:** User navigates to `/collections/[slug]` or clicks a category link

| Step | Actor | Action |
|------|-------|--------|
| 1 | System | Fetch collection + products from Shopify Storefront API (GraphQL) |
| 2 | System | Serve page via ISR — if cache hit, serve immediately; if miss, fetch and cache |
| 3 | System | Render `ProductGrid` with product cards (image, title, price) |
| 4 | User | Scans grid; clicks product card to proceed to TF-02 |

**End state:** User sees a populated collection page with all products in that collection.

**Failure paths:**
- Shopify API unreachable → ISR stale cache serves last known content (graceful degradation)
- Collection slug not found → 404 page
- Collection has 0 products → empty state with "check back soon" copy

**Obstacles:**
⚠️ ISR cache TTL must be tuned — too long and new products don't appear; too short and Vercel function costs spike. Starting value: 60s with on-demand revalidation via TF-13.

---

### TF-02: View product detail page

**Trigger:** User clicks a product card from TF-01 or arrives via direct URL

| Step | Actor | Action |
|------|-------|--------|
| 1 | System | Fetch product by handle from Shopify Storefront API |
| 2 | System | Render `ProductGallery` (images), `ProductActions` (variant selector, price, add-to-cart) |
| 3 | System | Pre-select first available variant by default |
| 4 | User | Views images, reads description, selects size/color variant |
| 5 | User | Clicks "Add to Cart" → TF-03 |

**End state:** User has reviewed the product and selected a variant.

**Failure paths:**
- Product not found (deleted from Shopify) → 404 page
- All variants out of stock → button disabled with "Out of stock" label; Printful OOS synced via Shopify inventory

**Obstacles:**
⚠️ Variant selection UX: SyntaxPress products have size + color variants. The default pre-selection must pick an in-stock variant — selecting an OOS variant by default causes confusing "add to cart" failures.

---

### TF-03: Add to cart

**Trigger:** User clicks "Add to Cart" on product detail page (TF-02)

| Step | Actor | Action |
|------|-------|--------|
| 1 | System | Validate a variant is selected; if not, show inline error |
| 2 | System | Check if `cartId` exists in cookie/localStorage |
| 3a | System | If no cart: call Shopify `cartCreate` mutation with selected variant + quantity |
| 3b | System | If cart exists: call Shopify `cartLinesAdd` mutation |
| 4 | System | Optimistic UI update — show item added immediately |
| 5 | System | Store `cartId` in cookie |
| 6 | System | Update cart item count in header |

**End state:** Item is in the Shopify-managed cart; `cartId` persisted for session continuity.

**Failure paths:**
- Variant not selected → block with inline error; do not call API
- Shopify API error → rollback optimistic update; show "Couldn't add to cart, try again"
- Variant sold out between page load and add → Shopify returns error; show "This item just sold out"

**Obstacles:**
⚠️ Cart persistence across sessions: `cartId` in localStorage survives browser close; cookie does not. Decision: use localStorage for `cartId` so returning users keep their cart. Shopify carts expire after 10 days of inactivity.

---

### TF-04: Checkout and place order

**Trigger:** User clicks "Checkout" from cart page or cart drawer

| Step | Actor | Action |
|------|-------|--------|
| 1 | System | Retrieve `checkoutUrl` from Shopify cart |
| 2 | System | Redirect user to Shopify-hosted checkout |
| 3 | User | Enters shipping address on Shopify checkout |
| 4 | User | Selects shipping method (Printful rates shown via Shopify) |
| 5 | User | Enters payment details (Shopify Payments / Shop Pay) |
| 6 | User | Confirms order |
| 7 | Shopify | Verifies payment; creates order; stores order record |
| 8 | Shopify | Sends confirmation email to customer |
| 9 | Shopify | Sends order webhook to Printful → TF-05 |

**End state:** Order is placed and recorded in Shopify. Customer receives confirmation email. Printful begins fulfillment.

**Failure paths:**
- Payment declined → Shopify checkout shows error; user retries on Shopify
- Address undeliverable → Shopify checkout shows error; Printful shipping rates unavailable for that region

**Decision points:**
- This flow is entirely Shopify-managed after redirect. Our system has no order data or order state — Shopify is the source of truth for orders.

---

### TF-05: Receive order confirmation and fulfillment tracking

**Trigger:** Shopify order created (fires automatically after TF-04 step 7)

| Step | Actor | Action |
|------|-------|--------|
| 1 | Shopify | Emits order webhook to Printful |
| 2 | Printful | Receives order; validates product/variant mapping |
| 3 | Printful | Produces and ships item |
| 4 | Printful | Sends tracking number back to Shopify |
| 5 | Shopify | Updates order status; sends shipping notification email with tracking link |

**End state:** Customer receives a shipping notification email with tracking. Order is complete from our perspective.

**Failure paths:**
- Printful product not mapped to Shopify variant → order fails at step 2; Printful sends error email to admin. Resolution: admin must fix variant mapping in Printful dashboard and re-submit order manually.
- Item out of stock at Printful → order on hold; Printful notifies admin. Resolution: admin contacts customer and either waits or refunds.

**Obstacles:**
⚠️ Printful variant mapping is set up in the Printful dashboard, not in our app. If TF-14 (direct publish to Shopify) is used, the variant IDs must be mapped correctly at publish time or fulfillment breaks silently.

---

### TF-06: Printful → Shopify product sync

**Trigger:** Admin creates or updates a product in the Printful dashboard (manual, outside this app)

| Step | Actor | Action |
|------|-------|--------|
| 1 | Admin | Creates/updates product in Printful dashboard |
| 2 | Printful | Syncs product + variants to connected Shopify store |
| 3 | Shopify | Product appears in Shopify admin |
| 4 | System | ISR cache stale — product not visible on storefront yet |
| 5 | Admin | Triggers revalidation manually (or waits for next cache miss) |

**End state:** Product visible on storefront.

**Failure paths:**
- Printful–Shopify sync not configured → products never appear in Shopify. This is a one-time setup requirement (external to the app).
- Sync succeeds but storefront cache not revalidated → product is in Shopify but not visible until ISR TTL expires or TF-13 fires.

**Decision points:**
⚡ TF-06 vs TF-14 — Two paths to get a product into Shopify: manual Printful sync (TF-06) and admin pipeline publish (TF-14). These must not double-publish. Resolution: TF-14 is the designed path for new designs; TF-06 is a manual fallback for edge cases. The admin pipeline UI should warn if a Shopify product already exists for a design before attempting TF-14.

---

### TF-07: Admin login

**Trigger:** User navigates to any `/admin/*` route

| Step | Actor | Action |
|------|-------|--------|
| 1 | System | Middleware checks for valid Supabase session cookie |
| 2a | System | If no session: redirect to `/admin/login` |
| 2b | System | If Supabase env vars missing: redirect to `/admin/not-configured` |
| 3 | User | Enters email + password on login page |
| 4 | Supabase | Verifies credentials; returns session token |
| 5 | System | Sets session cookie; redirects to `/admin/dashboard` |

**End state:** Admin is authenticated and viewing the dashboard.

**Failure paths:**
- Wrong credentials → Supabase returns error; show "Invalid email or password"
- No Supabase config → `/admin/not-configured` page shown; storefront is unaffected
- Session expires mid-session → middleware redirects to login; user re-authenticates

---

### TF-08: Create a new design run

**Trigger:** Admin clicks "New Run" on `/admin/runs`

| Step | Actor | Action |
|------|-------|--------|
| 1 | User | Enters run name (required), optional date and notes |
| 2 | System | Validates: name is non-empty, no duplicate name |
| 3 | System | Creates `Run` record in Supabase with `status = 'draft'` |
| 4 | System | Redirects to `/admin/runs/[id]` |
| 5 | User | Sees empty run with "Add Designs" CTA |

**End state:** Run exists in Supabase; ready to receive designs.

**Failure paths:**
- Duplicate run name → inline error; user must change name
- Supabase write error → show generic error; run not created

**Decision points:**
- Can a run be created with 0 designs? Yes — designs are added after creation, individually or via bulk import (TF-12).
- Can a run name be edited after creation? Yes — until the run is marked `complete`.

---

### TF-09: Process a design through the 5-step wizard

**Trigger:** Admin opens a design record within a run and starts the wizard

| Step | Actor | Action |
|------|-------|--------|
| 1 — Intake | User | Enters design metadata: title, niche/theme, description, tags, target audience |
| 2 | System | Saves `Design` record with `status = 'intake'` |
| 3 — Assets | User | Uploads TIFF source file (or confirms previously uploaded file exists) |
| 4 | System | Stores TIFF in Supabase Storage; queues Sharp processing job → TF-10 |
| 5 | System | Shows "Processing assets..." state; allows Copy step to begin (non-blocking) |
| 6 — Copy | User | Selects a listing copy template |
| 7 | System | Renders template with design metadata substituted into `{{placeholders}}` |
| 8 | User | Reviews and edits generated copy per platform |
| 9 | System | Saves finalized copy to `Design` record |
| 10 — Stage | System | Checks `asset_status = 'processed'` before allowing export — blocks if still processing |
| 11 | User | Selects target platforms for this design (Printful, Redbubble, TeePublic, etc.) |
| 12 | System | Generates per-platform export packages → TF-11 |
| 13 — Verify | User | Reviews all outputs: images correct size, copy correct, ZIP downloadable |
| 14 | User | Marks design as complete |
| 15 | System | Sets `design.status = 'complete'`; updates run progress counter |

**End state:** Design is fully staged with processed images, platform copy, and export ZIPs. Ready for upload.

**Failure paths:**
- TIFF upload too large → size limit error at step 3; user must compress or re-export source
- Image processing fails (TF-10) → Stage step shows error with retry; wizard blocked until resolved
- Copy step saved with unfilled `{{placeholders}}` → warn admin at Verify step; do not hard-block

**Obstacles:**
⚠️ Step 10 gate — the Stage step must not proceed until `asset_status = 'processed'`. If the wizard doesn't poll for processing status, admin can click into Stage while images are still generating and get empty export packages.

---

### TF-10: Process source image (TIFF/PNG/JPG → platform-specific outputs)

**Trigger:** Design advances past Assets step (TF-09 step 4) with a source file uploaded

**Source file formats:** TIFF is preferred (maximum print quality) but not universally accepted as a direct upload by all POD platforms. PNG and JPG are also valid source inputs. The pipeline accepts all three — the source format does not change the export outputs, which are always platform-specified PNGs/JPGs.

**Platform upload format requirements (distinct from source format):**
- Printful: accepts PNG, JPG (not TIFF direct upload)
- Printify: accepts PNG, JPG (not TIFF direct upload)
- Redbubble: accepts PNG, JPG, TIFF
- TeePublic: accepts PNG, JPG
- Society6: accepts PNG, JPG, TIFF
- Zazzle: accepts PNG, JPG, TIFF

The pipeline always exports platform-specific PNGs regardless of the source file format — this is what gets uploaded to each platform.

| Step | Actor | Action |
|------|-------|--------|
| 1 | System | Retrieves source file (TIFF, PNG, or JPG) from Supabase Storage |
| 2 | System | Sets `design.asset_status = 'processing'` |
| 3 | System | Runs Sharp pipeline: resize + convert to PNG for each platform spec |
| 4 | System | Platform specs: Printful main (4500×5400), Printful detail (1000×1000 square), Redbubble (7632×6480), TeePublic (4200×4800), Society6 (10800×10800) |
| 5 | System | Stores each output PNG in Supabase Storage under `designs/[id]/assets/[platform]/` |
| 6 | System | Sets `design.asset_status = 'processed'`; records output file paths |
| 7 | System | Wizard Stage step gate clears |

**End state:** All per-platform PNG variants generated and stored. Wizard can proceed to Stage.

**Failure paths:**
- Source file is corrupt or unreadable by Sharp → `asset_status = 'error'`; admin sees error with retry
- Source dimensions too small for required output → Sharp upscales (lossy); warn admin at Verify step with quality flag
- Supabase Storage write fails → `asset_status = 'error'`; partial outputs may exist — retry should overwrite cleanly

**Obstacles:**
⚠️ Sharp processing is async and potentially slow for large files (high-res TIFFs can be 100MB+). The wizard must poll `asset_status` and show a progress indicator — not assume processing completes instantly after upload.

⚠️ Platform spec table must be maintained as a config, not hardcoded. Redbubble and Society6 change their required dimensions periodically.

⚠️ If admin uploads a low-res JPG as source (e.g. 1200×1500) instead of a high-res TIFF, Sharp will upscale to meet platform specs and the output quality will be poor. The system must measure source dimensions on upload and flag if they fall below the highest platform's minimum requirement (Society6 at 10800×10800 sets the ceiling).

---

### TF-11: Generate platform export package

**Trigger:** Admin advances to Stage step in the wizard (TF-09 step 12); `asset_status = 'processed'`

| Step | Actor | Action |
|------|-------|--------|
| 1 | System | Reads selected platforms for this design |
| 2 | System | For each platform: fetch processed PNGs from Supabase Storage |
| 3 | System | Fetch finalized listing copy for this platform from `Design` record |
| 4 | System | Bundle: main image PNG + detail image PNG + listing copy `.txt` + platform spec sheet |
| 5 | System | Generate ZIP archive on-demand |
| 6 | System | Return ZIP as download response (not stored — generated per-request) |
| 7 | User | Downloads per-platform ZIP; copies listing text to clipboard |

**End state:** Admin has a per-platform ZIP ready for manual upload to each marketplace.

**Failure paths:**
- Processed PNG missing (storage gap) → show error per platform; admin can re-trigger TF-10
- Copy not finalized (unfilled placeholders) → warn but allow download; admin's responsibility to fix
- ZIP generation fails → show error; admin can retry

**Decision points:**
- ZIPs are generated on-demand (not pre-stored) for v1 — avoids storage costs for packages that may never be downloaded. If export volume grows, pre-generation at Stage time becomes a better trade-off.

---

### TF-12: Bulk import designs from spreadsheet + ZIP

**Trigger:** Admin uploads `.xlsx` spreadsheet + ZIP of TIFF source files on the import page

| Step | Actor | Action |
|------|-------|--------|
| 1 | User | Uploads `.xlsx` + `.zip` files |
| 2 | System | Validates `.xlsx` schema — required columns: `title`, `niche`, `description`, `tags`, `filename` |
| 3 | System | Reports row-level validation errors immediately (before processing) |
| 4 | System | Extracts ZIP; lists image filenames |
| 5 | System | Matches `filename` column in each row to extracted files |
| 6 | System | Flags unmatched rows (spreadsheet row with no matching file) and unmatched files (file with no matching row) |
| 7 | System | For each matched row: create `Design` record + store TIFF in Supabase Storage |
| 8 | System | Queues TF-10 for each created design |
| 9 | System | Shows import summary: N designs created, M failed, P unmatched files |

**End state:** All matched designs are created and queued for image processing. Admin reviews summary and handles failures.

**Failure paths:**
- `.xlsx` missing required columns → reject entire import with schema error before processing anything
- ZIP too large (>500MB) → reject with size error; admin should split the batch
- Row has filename but file is missing → row-level error; other rows still import
- Duplicate design title within the same run → warn but allow; admin decides

**Obstacles:**
⚠️ Import is an all-or-nothing transaction per matched row, but the full import batch is not atomic. If the server crashes mid-import, some designs are created and some are not. The summary page must be idempotent — re-running the same import should detect already-created designs by filename and skip them.

---

### TF-13: Shopify webhook → ISR cache revalidation

**Trigger:** Shopify sends `product.updated` or `product.created` webhook

| Step | Actor | Action |
|------|-------|--------|
| 1 | Shopify | POST to `/api/revalidate` with payload + HMAC signature header |
| 2 | System | Verify HMAC signature using `SHOPIFY_WEBHOOK_SECRET` |
| 3 | System | If invalid signature → return 401; do not revalidate |
| 4 | System | Extract product handle from payload |
| 5 | System | Call `revalidatePath('/products/[handle]')` and `revalidatePath('/collections/[affected-collection]')` |
| 6 | System | Return 200 |

**End state:** Updated product pages are revalidated and will serve fresh content on next request.

**Failure paths:**
- Invalid signature → 401; Shopify will retry up to 19 times over 48 hours
- `revalidatePath` throws → 500; Shopify retries. Stale cache persists until TTL expires.
- Shopify sends an event for a product we don't serve (e.g. draft product) → revalidate anyway; Next.js handles the no-op gracefully

---

### TF-14: Direct publish design to Shopify

**Trigger:** Admin clicks "Publish to Shopify" in wizard Stage step

| Step | Actor | Action |
|------|-------|--------|
| 1 | System | Check: design `asset_status = 'processed'`, copy finalized |
| 2 | System | Check: no existing Shopify product for this design (prevent double-publish) |
| 3 | System | Call Shopify Admin API: `productCreate` with title, description, tags, product type |
| 4 | System | Upload main mockup PNG as product image |
| 5 | System | Create variants (size × color matrix) with Printful variant IDs mapped |
| 6 | System | Set product status = `active`; assign to relevant collections |
| 7 | Shopify | Product goes live on storefront |
| 8 | System | Store Shopify product ID on `Design` record |
| 9 | System | Trigger TF-13 revalidation for affected collection pages |
| 10 | System | Show admin: "Published — [View on Shopify]" confirmation with link |

**End state:** Product is live on Shopify storefront; visible to customers immediately.

**Failure paths:**
- Shopify Admin API auth error → show error; admin checks `SHOPIFY_ADMIN_ACCESS_TOKEN` config
- Shopify product already exists for this design (caught at step 2) → warn admin; offer link to existing product; do not duplicate
- Printful variant IDs not mapped → publish succeeds but fulfillment will fail at order time. System should warn if variant map is incomplete.
- Network error mid-publish (partial create) → design shows partial state; admin can retry. Retry must check for partial product in Shopify before creating a new one.

**Obstacles:**
⚠️ Printful variant ID mapping is the most fragile step. The Printful product template (e.g. "Bella+Canvas 3001 Unisex Tee") has specific variant IDs per size+color combination. These must be stored in the app and kept in sync with Printful's catalog. A stale mapping causes silent fulfillment failures.

---

## Cross-Flow Contradictions

**⚡ TF-06 vs TF-14 — Two paths to Shopify**
TF-06 (Printful dashboard sync) and TF-14 (admin pipeline publish) both result in a product in Shopify. If both run for the same design, duplicate products appear on the storefront.
**Resolution:** TF-14 is the canonical path for designs managed in this app. TF-06 is a manual fallback. The Stage step in TF-14 must check for an existing Shopify product by title or handle before creating a new one, and warn the admin if found.

**⚡ TF-10 async processing vs TF-09 Stage step gate**
Image processing (TF-10) is async but the Stage step in TF-09 requires it to be complete. If the wizard doesn't poll for `asset_status`, the admin can navigate to Stage while processing is still running and receive empty or incomplete export packages.
**Resolution:** Stage step is hard-gated on `asset_status = 'processed'`. The wizard must poll `asset_status` every 3–5 seconds while on the Assets or Copy step and show a clear "Images processing…" state. Stage tab is disabled until the gate clears.

**⚡ TF-05 fulfillment failure vs TF-14 publish**
If TF-14 publishes a product with an incorrect Printful variant mapping, orders placed via TF-04 will fail at TF-05 step 2 (Printful rejects unknown variant). The failure is silent from the customer's perspective — they receive a confirmation email but the item never ships.
**Resolution:** TF-14 should validate Printful variant map completeness before publishing (warn, not block). Admin must verify Printful sync after every publish.

---

## Missing Flows

**❓ Design rejection / discard within a run**
Currently not modeled. If an admin decides a design in a run should not be published (copy not right, image quality poor), there is no "reject" or "archive" flow. The design would sit as incomplete forever.
**Decision:** Add `design.status = 'discarded'` state. A discarded design is excluded from run progress counts and export but not deleted. Low priority for v1 — add to Phase 3 backlog.

**❓ Listing copy template creation / editing**
The `TemplateEngine` service is built but there is no UI mapped for creating or editing templates. Templates are currently seeded directly into the database.
**Decision:** Template management UI (CRUD) is a Performance feature in `kano.md`. Flows for create/edit/delete template are deferred to Phase 3 backlog — Phase 2 schema must support it.

**❓ Run completion and handoff**
No flow models what happens when all designs in a run are complete. Does the run auto-close? Does the admin mark it done? What does "done" enable?
**Decision:** Admin manually marks run `complete` when all designs are verified. A complete run is read-only. Add `status: complete` transition to TF-08's run lifecycle.

---

## Context Grouping

Pre-seeds `design/bounded-contexts.md`:

| Bounded Context Candidate | Flows |
|--------------------------|-------|
| **Catalog & Discovery** | TF-01, TF-02 |
| **Cart & Checkout** | TF-03, TF-04 |
| **Fulfillment** | TF-05, TF-06 |
| **Admin Auth** | TF-07 |
| **Run Management** | TF-08 |
| **Design Pipeline** | TF-09, TF-10, TF-11 |
| **Import** | TF-12 |
| **Platform Integration** | TF-13, TF-14 |
