# Kano Model — SyntaxPress

**Phase 0 artifact. Last reviewed: 2026-06-09**

Kano classes:
- **Must-be** — expected baseline; absence causes dissatisfaction, presence is not noticed
- **One-dimensional** — more = better; directly proportional to satisfaction
- **Attractive** — unexpected delight; absence is fine, presence is a differentiator
- **Indifferent** — presence or absence has no meaningful effect
- **Reverse** — actively unwanted; presence causes dissatisfaction
- **Future** — agreed value but explicitly out of v1 scope

---

## Storefront

| Feature | Class | Notes |
|---------|-------|-------|
| Product pages (image, title, price, description) | Must-be | Core — without this nothing works |
| Shopping cart | Must-be | Shopify-managed |
| Checkout + payment | Must-be | Shopify-managed |
| Order confirmation + email | Must-be | Printful/Shopify-managed |
| Mobile responsive layout | Must-be | Non-negotiable for ecommerce |
| Collections / browse by category | Must-be | Primary navigation pattern |
| About / brand story page | Must-be | Sets the typography-studio tone |
| Printful → Shopify product sync (fulfillment) | Must-be | Active integration — only live fulfillment path in v1 |
| Fast page load (ISR + CDN via Vercel) | One-dimensional | More speed = more conversion |
| Number of products in catalog | One-dimensional | More designs = more discovery surface |
| Mythical brutalist letterpress visual identity (Cormorant Garamond, oxblood/ink/paper, dark hero, extreme type scale, esoteric brand voice) | Attractive | Core differentiator — the brand is a recognition for its buyer, not a pitch to everyone |
| Gift guide / curated collection pages | Attractive | High-intent seasonal traffic |
| QR code bridge (craft fair → online store) | Attractive | Unique to this business model; offline + online |
| FAQ / Contact page | Indifferent | Low traffic, low impact on conversion |
| Product search bar | Indifferent | Catalog small enough to browse; adds complexity |
| Wishlist | Indifferent | Low POD value, adds complexity |
| Product reviews | Indifferent | Low priority until sales volume justifies it |
| Pop-ups / email capture modals | Reverse | Kills the studio aesthetic |
| Etsy Storefront API integration | Future | Primary revenue channel but API publish is a future phase |
| Redbubble / TeePublic / Society6 / Zazzle direct publish | Future | Manual upload workflow until admin pipeline is complete |

---

## Admin Pipeline

| Feature | Class | Notes |
|---------|-------|-------|
| Login / auth (Supabase) | Must-be | Built |
| Design library (list + detail view) | Must-be | Built |
| Run creation + management | Must-be | Core pipeline container |
| 5-step wizard per design (intake → assets → copy → stage → verify) | Must-be | The primary workflow |
| Image processing: TIFF → platform-specific PNGs (Sharp) | Must-be | No staging without correctly sized assets |
| Platform export packages (per-platform ZIP / clipboard) | Must-be | Primary output for manual-upload platforms |
| Listing copy templates with `{{placeholder}}` syntax | Must-be | Built in service layer |
| Bulk import from spreadsheet (.xlsx) + ZIP of source files | One-dimensional | More designs imported at once = less manual data entry |
| Listing copy template management UI (CRUD) | One-dimensional | More template flexibility = faster per-platform copy |
| Run progress dashboard (status across all designs in a run) | One-dimensional | More visibility = faster QA and handoff |
| Direct publish to Shopify via API | Attractive | Removes a manual step in the stage phase |
| Gang sheet processor integration (Adobe Illustrator / ExtendScript) | Future | External project to be wired in later |
| Direct publish to Etsy via API | Future | High value but not in v1 |
| Export spec configuration UI | Indifferent | Config is stable — database rows are sufficient |
| Run history / analytics dashboard | Indifferent | Useful later, not blocking v1 |

---

## v1 Scope Decision

**In scope:** all Must-be and One-dimensional features, plus the three Attractive storefront features (visual identity, gift guides, QR bridge) and Shopify direct publish from the admin.

**Out of scope for v1:** all Future items (Etsy API, gang sheet, other marketplace direct publish), Indifferent features, and Reverse items.

**Advance criteria met:** human confirmed classifications and scope on 2026-06-09.
