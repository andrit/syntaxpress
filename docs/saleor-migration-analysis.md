# Saleor Migration Analysis — SyntaxPress

**Written:** 2026-06-10  
**Context:** Phase 0 complete. This analysis captures how transferable the Phase 0 DDD work is if SyntaxPress later migrates from Shopify to Saleor (the Phase 2 enterprise/learning path described in CLAUDE.md).

---

## Summary

The Phase 0 DDD work makes a Saleor migration a **context-level swap, not a codebase rewrite**. ~70% of the codebase is Shopify-agnostic and transfers untouched. ~30% — the storefront integration layer, checkout, and fulfillment plumbing — needs replacement. The bounded context boundaries were drawn in the right places.

---

## What Transfers Completely (~70%)

Everything on the admin side of the Shopify boundary is platform-agnostic. The Phase 0 work explicitly drew Shopify as a *conformist* dependency — the storefront bends to Shopify's model, not the other way around. That decision is what makes migration tractable.

| Context | Transfers? | Reason |
|---------|-----------|--------|
| Design Pipeline | ✅ 100% | Runs, Designs, asset processing, copy generation, export packages — zero Shopify dependency |
| Run Management | ✅ 100% | Pure admin domain |
| Template Library | ✅ 100% | Pure admin domain |
| Bulk Import | ✅ 100% | Creates Design records, independent of storefront |
| Admin Identity (Supabase Auth) | ✅ 100% | Supabase is independent of Shopify |
| Glossary — admin terms | ✅ 100% | Run, Design, PlatformCopy, WizardStep, etc. are all platform-agnostic |
| Task flows TF-07 through TF-14 | ✅ 100% | All admin pipeline flows |
| User flows UF-07 through UF-14 | ✅ 100% | All admin UX flows |
| All Phase 2 schema tables | ✅ 100% | `runs`, `designs`, `platform_copies`, `platform_exports`, `copy_templates`, `printful_variant_maps` |

---

## What Needs Replacement (~30%)

### Storefront context — rewrite

**Current:** Conformist over Shopify Storefront API (GraphQL). We call their API and render what they give us. Cart state lives as Shopify `cartId` in localStorage.

**Saleor equivalent:** Saleor also exposes a GraphQL Storefront API, but the schema differs significantly. Key differences:
- Cart → Saleor uses a `Checkout` object (not a `Cart`) from first item add
- Variants → Saleor's variant model uses `ProductVariant` with `attributes` instead of Shopify's `selectedOptions`
- Checkout → Saleor has a multi-step GraphQL mutation flow (`checkoutEmailUpdate`, `checkoutShippingAddressUpdate`, `checkoutPaymentCreate`, `checkoutComplete`) rather than Shopify's hosted redirect

The conformist pattern stays — we'll still be conforming to whoever owns the storefront API. The integration code in `src/lib/shopify/` gets replaced with `src/lib/saleor/`. The bounded context boundary (`src/app/(storefront)/`) remains structurally the same.

**Effort:** Medium. New API client, new GraphQL queries, new cart/checkout state management.

### Checkout flow — rework

**Current:** Shopify-hosted checkout via redirect. Our codebase has almost no checkout code — we redirect to `checkoutUrl` and Shopify handles everything.

**Saleor equivalent:** Saleor checkout is native to the application — no redirect. We build the checkout UI directly (address form, shipping method selector, payment). Saleor integrates with Stripe directly (not Shopify Payments).

This is also the point where Stripe enters the stack, which aligns with the CLAUDE.md Phase 2 description ("Docker, Terraform, Stripe, Sanity CMS"). Stripe would handle payment processing; Saleor would handle order management.

**Effort:** High. The checkout experience needs to be built from scratch — it doesn't exist in the current codebase because Shopify owned it.

### Fulfillment context — rework

**Current:** Shopify → Printful via Shopify's native Printful integration. Shopify sends order webhooks to Printful automatically. We observe but own nothing.

**Saleor equivalent:** Saleor does not have a native Printful integration. Options:
- Use Saleor's fulfillment plugin system to build a Printful plugin
- Build a webhook handler that listens for Saleor's `ORDER_PAID` event and submits orders to Printful API directly

The "observed, not owned" context boundary stays correct. The plumbing between the order event and Printful changes.

**Effort:** Medium. Printful API is well-documented. The variant mapping table (`printful_variant_maps`) already defined in Phase 0 transfers directly.

### Platform Integration context — rework

**Current:** `PublishToShopify` calls the Shopify Admin API to create products with Printful-mapped variants.

**Saleor equivalent:** Saleor has its own product management API. A `PublishToSaleor` command would call Saleor's GraphQL API to create `Product` + `ProductVariant` objects. The Anti-Corruption Layer (ACL) pattern stays — we still need to translate our internal `Design` model to the target platform's product schema.

**Printful variant mapping:** The `printful_variant_maps` table concept transfers. Saleor's variant model uses `attributes` (size, color as attribute values) rather than Shopify's variant `selectedOptions`. The IDs may differ; the mapping approach does not.

**Effort:** Medium. New product creation API calls, updated variant mapping, same ACL pattern.

### ISR revalidation — minor rework

**Current:** Shopify sends `product.updated` webhook → we verify HMAC → call `revalidatePath()`.

**Saleor equivalent:** Saleor sends different webhook event types (e.g. `PRODUCT_UPDATED`) with different payload schemas and different signature verification. Same `revalidatePath()` pattern, different inbound format.

**Effort:** Low. Same pattern, swap the inbound parsing.

---

## The Structural Advantage

The Phase 0 bounded context boundaries mean the migration is surgical:

```
Replace:
  src/lib/shopify/           → src/lib/saleor/
  src/app/api/revalidate/    → updated webhook handler
  src/lib/platform/publish   → PublishToSaleor
  Fulfillment plumbing       → Saleor ORDER_PAID → Printful API

Keep untouched:
  src/lib/designs/           (entire Design Pipeline)
  src/lib/runs/
  src/lib/templates/
  src/lib/import/
  src/lib/supabase/          (auth unchanged)
  All design/ Phase 0 docs
  All database migrations for admin tables
```

No changes to the admin dashboard, the wizard, the image processing pipeline, the export package system, or the bulk import flow.

---

## One Caveat: Printful Variant Mapping

The `printful_variant_maps` table was designed assuming Printful's Shopify native sync (where Printful manages variant IDs within Shopify's variant system). In a Saleor context, Printful variant IDs still exist but the mapping target changes from Shopify `variantId` to Saleor `ProductVariant.id`.

The table structure transfers — `product_type + size + color → printful_variant_id` — but the `shopify_variant_id` column becomes `saleor_variant_id` and the seeding process changes. This is a column rename and re-seed, not a schema rethink.

---

## New Contexts Added by Saleor Migration

| New context | What it adds |
|------------|-------------|
| **Payments (Stripe)** | New context not needed with Shopify (Shopify Payments was external). Stripe webhook handler, `payment_intent.succeeded` → order fulfillment trigger. |
| **Content (Sanity CMS)** | Mentioned in CLAUDE.md Phase 2 plan. Would sit alongside the Storefront context for managing editorial content (brand story, gift guides, blog). |
| **Saleor Admin** | Saleor has its own admin dashboard for product management. Our admin pipeline stays separate — Saleor admin manages the storefront catalog; our admin manages the production pipeline. These are distinct tools for distinct jobs. |

---

## Recommendation

If the Saleor migration is ever undertaken, the correct order is:

1. Phase 0 is already done and fully transferable — no re-do needed
2. Re-run Phase 2 (Core Schema) to add Stripe payment tables and update the variant mapping column names
3. Re-run Phase 1 (Scaffold) for Saleor SDK, Stripe SDK, Sanity SDK if adding CMS
4. Replace storefront context (Saleor Storefront API client)
5. Build checkout UI (the single biggest new build — didn't exist with Shopify)
6. Replace fulfillment webhook handler (Saleor ORDER_PAID → Printful)
7. Replace Platform Integration publish (PublishToSaleor)
8. Admin pipeline, Run Management, Design Pipeline, Template Library, Bulk Import — untouched
