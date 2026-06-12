# Event Storm — SyntaxPress

**Phase 0 artifact. Last reviewed: 2026-06-10**

Derived from `design/task-flow.md` and `design/user-flow.md`. Events are meaningful domain transitions — not CRUD saves. Hotspots are architectural decisions that must be resolved before Phase 2 schema is written.

---

## Domain Events

### Storefront
- `CartCreated`
- `CartLineAdded`
- `CartLineRemoved`
- `ProductCacheInvalidated`
- `ShopifyWebhookReceived`

### Order & Fulfillment *(Shopify + Printful managed — we observe, don't act)*
- `OrderPlaced`
- `PrintfulOrderCreated`
- `PrintfulOrderFailed`
- `TrackingNumberReceived`
- `OrderShipped`

### Admin Auth
- `AdminSessionStarted`
- `AdminSessionExpired`

### Run Management
- `RunCreated`
- `RunDesignAdded`
- `RunCompleted`

### Design Pipeline
- `DesignIntakeCompleted`
- `SourceFileUploaded`
- `SourceFileDimensionsWarned`
- `AssetProcessingStarted`
- `AssetProcessingCompleted`
- `AssetProcessingFailed`
- `CopyGenerated`
- `UnfilledPlaceholderDetected`
- `CopyFinalized`
- `ExportPackageGenerated`
- `DesignMarkedComplete`
- `DesignDiscarded`

### Platform Integration
- `DesignPublishedToShopify`
- `ShopifyPublishFailed`
- `ShopifyDuplicateDetected`

### Bulk Import
- `ImportStarted`
- `ImportValidated`
- `ImportRowFailed`
- `DuplicateDesignDetected`
- `ImportCompleted`

---

## Commands → Events

| Command | Actor | Event(s) |
|---------|-------|----------|
| `AddToCart` | Customer | `CartCreated` (if no cart) or `CartLineAdded` |
| `RemoveFromCart` | Customer | `CartLineRemoved` |
| `Login` | Admin | `AdminSessionStarted` |
| `CreateRun` | Admin | `RunCreated` |
| `AddDesignToRun` | Admin | `RunDesignAdded` |
| `CompleteRun` | Admin | `RunCompleted` |
| `SaveDesignIntake` | Admin | `DesignIntakeCompleted` |
| `UploadSourceFile` | Admin | `SourceFileUploaded` → (policy) `AssetProcessingStarted` |
| `ProcessSourceFile` | System | `AssetProcessingStarted` → `AssetProcessingCompleted` or `AssetProcessingFailed` |
| `GenerateCopy` | System | `CopyGenerated` |
| `SaveCopy` | Admin | `CopyFinalized` (+ `UnfilledPlaceholderDetected` if applicable) |
| `GenerateExportPackage` | Admin | `ExportPackageGenerated` |
| `PublishToShopify` | Admin | `DesignPublishedToShopify` or `ShopifyPublishFailed` or `ShopifyDuplicateDetected` |
| `MarkDesignComplete` | Admin | `DesignMarkedComplete` |
| `DiscardDesign` | Admin | `DesignDiscarded` |
| `BulkImportDesigns` | Admin | `ImportStarted` → `ImportValidated` → `ImportCompleted` (+ `ImportRowFailed` per bad row, + `DuplicateDesignDetected` per duplicate) |
| `RevalidateCache` | System (Shopify webhook) | `ProductCacheInvalidated` |

---

## Policies

*"Whenever [event] → [command]"*

1. **Whenever `SourceFileUploaded`** → check source dimensions against platform minimums → if below Printful minimum threshold, emit `SourceFileDimensionsWarned` immediately (before processing begins)

2. **Whenever `SourceFileUploaded`** → `ProcessSourceFile` (begin Sharp pipeline; set `asset_status = 'processing'`)

3. **Whenever `AssetProcessingCompleted`** → unlock Stage step in wizard (clear `asset_status` gate)

4. **Whenever `AssetProcessingFailed`** → set `design.asset_status = 'error'`; surface retry action in wizard; block Stage step

5. **Whenever `CopyFinalized`** and copy contains `{{unfilled}}` placeholders → emit `UnfilledPlaceholderDetected`; flag inline on Copy step and persistently on Verify step and run dashboard

6. **Whenever `DesignPublishedToShopify`** → `RevalidateCache` for the affected product handle and its parent collection pages; store Shopify product ID on Design record

7. **Whenever `ShopifyWebhookReceived`** (product.updated or product.created) → verify HMAC signature → `RevalidateCache`

8. **Whenever `ImportCompleted`** → create Design records for each matched row; queue `ProcessSourceFile` for each Design with a source file

9. **Whenever `DuplicateDesignDetected`** during import → warn admin per row; do not auto-skip; require explicit admin decision

10. **Whenever `RunCompleted`** → lock Run to read-only; completed designs may still be individually re-opened for copy edits

11. **Whenever `Stage` step is opened** and `asset_status ≠ 'processed'` → block step with processing status indicator; poll every 5 seconds until `AssetProcessingCompleted` or `AssetProcessingFailed`

12. **Whenever `AdminSessionExpired`** mid-wizard → catch 401 on next API call; preserve in-progress form state to localStorage; redirect to login; restore state on return

---

## Read Models

| Name | What it shows | When it's needed |
|------|---------------|-----------------|
| `CollectionPage` | Product grid — image (showing the typography saying), title, price, in-stock status | Customer browsing; must show saying clearly at card size |
| `ProductDetailPage` | Image gallery, variant selector (only show selectors with >1 option), price, shipping estimate, add-to-cart | Customer evaluating a product; shipping time must appear here, not only at checkout |
| `CartSummary` | Line items, quantities, subtotal, checkout CTA | Customer reviewing cart before checkout |
| `AdminDashboard` | Run list (sorted newest first), in-progress run summary, processing queue status | Admin landing page after login |
| `RunDetailPage` | Designs in run with status per design (intake / assets / copy / stage / verify / complete / discarded), completion %, import and add-design entry points | Admin managing a batch |
| `WizardIntakeStep` | Design metadata form with "copy from previous design" shortcut for repeated fields (niche, tags) | Admin entering design metadata |
| `WizardAssetsStep` | File upload zone (accepts TIFF/PNG/JPG), upload progress, processing status, dimension check result | Admin uploading source file; must show dimension warning immediately on upload |
| `WizardCopyStep` | Per-platform copy editor; `{{placeholders}}` highlighted; template selector; platform tabs | Admin reviewing and editing generated listing copy |
| `WizardStageStep` | Platform selector with "select all"; per-platform export download links; Shopify publish CTA with variant mapping status; re-generate option | Admin generating and downloading export packages |
| `WizardVerifyStep` | Output summary — images (with quality flags), copy (with placeholder warnings), export status per platform; "Mark Complete" CTA | Admin final review before marking design done |
| `ImportSummaryPage` | Total rows, matched / created / failed / unmatched files; row-level error detail; list of designs that need missing assets attached | Admin reviewing bulk import results |
| `RunProgressDashboard` | All designs in run: status badge, platform export completion, placeholder warnings, quality flags | Admin tracking batch completion at a glance |

---

## Hotspots

**❗ H-01: Sharp processing timeout on Vercel**
Sharp image processing for large source files (100MB+ TIFFs) will exceed Vercel's function timeout (10s on hobby plan, 60s on pro). Options: (a) process inline with streaming and a longer timeout on Vercel Pro, (b) offload to a Supabase Edge Function or background job, (c) limit accepted file size to what inline processing can handle. **Must decide before Phase 3 — affects API route design and infrastructure choice.**

**❗ H-02: ZIP generation response size limit**
On-demand ZIP generation in a Vercel function response is capped at 4.5MB (hobby) / larger on pro, but still problematic for multi-platform packages containing 4–5 high-res PNGs per design. Alternative: pre-generate ZIPs to Supabase Storage at Stage time and serve a signed download URL. **Must decide before Phase 3 — affects export route design.**

**❗ H-03: Printful variant mapping not in current schema**
`PublishToShopify` (TF-14) requires Printful product template variant IDs (size × color → Printful variant ID) to create Shopify variants that route to Printful for fulfillment. These IDs are not stored anywhere in the current data model. **Phase 2 schema must include a variant mapping table or the publish feature cannot be built.**

**❗ H-04: Source file dimension thresholds need explicit definition**
The dimension check on upload warns if the source file is "too small," but the threshold is undefined. Society6 requires the highest resolution (10800×10800 equivalent), but flagging every non-Society6 file as a warning will train the admin to ignore the warning. Proposed tiered thresholds: `error` if below Printful minimum (4500×5400), `warn` if below Society6 minimum but above Printful minimum. **Must agree on thresholds before Phase 2 — they belong in platform config, not hardcoded.**

**❗ H-05: Design status enum must be defined now**
The `Design` record needs a status that covers: `intake` / `assets` / `copy` / `stage` / `complete` / `discarded`. If `discarded` is not in the enum at Phase 2, there is no way to hide bad designs from run progress counts without deleting them. Deletion is dangerous — the source TIFF and any generated assets would also need cleanup. **Add `discarded` to the Phase 2 schema.**

**❗ H-06: Shopify publish dedup key**
Duplicate prevention for `PublishToShopify` currently relies on checking for a matching product by title or handle in Shopify. Handles are generated from titles and can collide with unrelated products, or the same design title used in a different run. More reliable: store `shopify_product_id` on the Design record after first publish and use that as the canonical dedup key. **Phase 2 schema must include `shopify_product_id` (nullable) on Design.**

**❗ H-07: Order visibility — Shopify is the source of truth**
SyntaxPress has no order data. If the admin ever needs to see order history, fulfillment status, or revenue data, it must be fetched from the Shopify Admin API on demand. **Scope decision for v1: do not surface order data in the admin dashboard. If this changes, it becomes its own bounded context (Order Intelligence) in a future phase.**

**❗ H-08: Cart persistence across devices**
Shopify `cartId` stored in localStorage is device-specific. A customer who adds items on mobile and switches to desktop loses their cart. Shopify does support persistent carts for logged-in Shopify accounts, but SyntaxPress does not use Shopify customer auth (no accounts). **For v1: accept this limitation. If Shopify customer accounts are added later, cart persistence becomes automatic.**

---

## Bounded Context Candidates

Pre-seeds `design/bounded-contexts.md`:

**Storefront**
Events: `CartCreated`, `CartLineAdded`, `CartLineRemoved`, `ProductCacheInvalidated`, `ShopifyWebhookReceived`
Note: Shopify owns cart and checkout state. Our bounded context is the Next.js integration layer — product pages, cart UI, ISR revalidation. No custom order data.

**Fulfillment** *(observed, not owned)*
Events: `OrderPlaced`, `PrintfulOrderCreated`, `PrintfulOrderFailed`, `TrackingNumberReceived`, `OrderShipped`
Note: Shopify and Printful are the actors. We have no commands in this context for v1. Relevant only as a downstream dependency of `Platform Integration`.

**Admin Auth**
Events: `AdminSessionStarted`, `AdminSessionExpired`
Note: Supabase Auth owns the identity. Our context manages session state and redirect behavior. Small context — may merge into Run Management or Design Pipeline in Phase 2.

**Run Management**
Events: `RunCreated`, `RunDesignAdded`, `RunCompleted`
Aggregate root: `Run`
Invariants: a Run cannot be completed unless all designs are in `complete` or `discarded` status.

**Design Pipeline**
Events: `DesignIntakeCompleted`, `SourceFileUploaded`, `SourceFileDimensionsWarned`, `AssetProcessingStarted`, `AssetProcessingCompleted`, `AssetProcessingFailed`, `CopyGenerated`, `UnfilledPlaceholderDetected`, `CopyFinalized`, `ExportPackageGenerated`, `DesignMarkedComplete`, `DesignDiscarded`
Aggregate root: `Design`
Invariants: Stage step cannot begin until `asset_status = 'processed'`; a Design cannot be marked complete while `asset_status = 'error'`.

**Platform Integration**
Events: `DesignPublishedToShopify`, `ShopifyPublishFailed`, `ShopifyDuplicateDetected`
Note: owns the Shopify Admin API publish flow and ISR revalidation. Depends on Design Pipeline (needs processed assets + finalized copy). Depends on Shopify (external).

**Bulk Import**
Events: `ImportStarted`, `ImportValidated`, `ImportRowFailed`, `DuplicateDesignDetected`, `ImportCompleted`
Note: this context produces `Design` records — it is a factory for the Design Pipeline context. May not need its own service in Phase 2 if the volume of import logic is small; could live as a method on the Design service.
