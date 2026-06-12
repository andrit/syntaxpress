# POD Business — Complete Project Summary & Claude Project Onboarding

## What We Covered (Full Conversation Summary)

This document summarizes the entire planning conversation and provides onboarding instructions for continuing this work in a dedicated Claude Project.

---

### 1. Business Model & Marketplace Strategy

We established a print-on-demand business selling custom t-shirts, sweatshirts, bumper stickers, mugs, and wall art, starting with artfully typeset sayings across niche, interest-based, and gift-oriented themes.

**Marketplace strategy (launch order):**

- **Redbubble** — lowest friction entry, zero risk, broad product range, lower margins. Use as a testing ground.
- **Etsy + Printful** — primary revenue channel. Branded store, better margins (35-50%), Printful handles fulfillment automatically.
- **Society6** — strong for wall art and photography-based products.
- **TeePublic** — similar to Redbubble, different audience.
- **Zazzle** — strong for bumper stickers specifically.
- **Merch by Amazon** — apply early (waitlist), massive audience, very competitive.

**Key decision:** Start on 2-3 marketplaces to validate which designs sell, then build a custom website once you have proven winners.

---

### 2. Design Production System

We built a complete design production workflow:

- **Folder structure:** Designs / [Collection] / Source Files, Export Ready, Mockups, Listing Copy
- **Platform specs:** Apparel 4500x5400px, Mugs 4500x1900px, Stickers 3000+px, Wall Art 6000+px — all 300 DPI, PNG transparent background
- **8-step per-design checklist:** Concept → Font Selection → Color Choices → Build → Review → Export → Mockups → Listing Prep
- **Quality control checks:** Spelling, transparency, font licenses, trademark clearance, light/dark versions, thumbnail readability
- **Batch production method:** Work in assembly-line phases (all ideation, then all production, then all uploading) rather than one design at a time

**Tool recommendations:** Canva Pro ($13/mo) for text designs + Lightroom ($10/mo) for photography + Placeit ($7.47/mo) for mockups = ~$30/month starter stack. Full tool comparison with zero-budget through enterprise options documented in the spreadsheet deliverable.

---

### 3. Marketing Strategy

**Platform SEO** is the #1 priority — title optimization, what/who/when tag framework, keyword-rich descriptions.

**Pinterest strategy (primary free traffic channel):**

- Pinterest Business account with 5-8 keyword-rich boards
- 3-5 pin variations per product (lifestyle, flat lay, gift guide, text overlay, video)
- Vertical 2:3 ratio (1000x1500px), 5-10 fresh pins/week
- Seasonal content calendar pinning 6-8 weeks ahead of holidays
- Pinterest SEO using search bar suggestions for real keywords

**Social media approach:** Pick ONE platform and go deep. Pinterest recommended for POD. TikTok for video-comfortable creators. Instagram for visual brand building.

**Offline marketing:**

- Craft fairs, flea markets, farmers markets, seasonal festivals
- Wear your own products as walking billboards
- Local consignment at gift shops, coffee shops, boutiques
- QR codes bridging offline to online on all materials
- Hyperlocal designs (town pride, local landmarks) for zero-competition niche
- Bulk sticker orders for high-margin low-cost fair inventory
- Heat press at booth for on-demand printing (spectacle + reduced risk)

**Email list building** from day one — Klaviyo free tier, welcome series, post-purchase follow-up, abandoned cart recovery.

**Paid advertising** — wait until 50+ organic sales. Start with Etsy Ads on proven winners, then Pinterest Ads, then Facebook/Instagram.

---

### 4. Etsy + Printful Store Setup

Step-by-step process documented:

1. Create Printful account (free)
2. Create Etsy shop with placeholder listing
3. Add Printful as production partner in Etsy
4. Connect Printful to Etsy via dashboard
5. Create products in Printful (not Etsy), publish to Etsy
6. Products appear as drafts — confirm production partner, publish
7. Enable automatic fulfillment

**Fee structure:** $0.20/listing + 6.5% transaction fee + 3% + $0.25 processing. Target 35-50% margins.

---

### 5. Custom Website Architecture (Shopify Path)

**Recommended architecture:** Next.js + Shopify + Printful on Vercel

- **Shopify** as backend (product catalog, cart, checkout, payments, orders)
- **Printful** as fulfillment app (connects to Shopify same as Etsy)
- **Next.js** as custom frontend (Storefront GraphQL API)
- **Vercel** as hosting (automatic CI/CD from Git)

Starting template: Next.js Commerce from Vercel, pre-configured with Shopify integration.

Both Etsy and Shopify run simultaneously from the same Printful account — same designs, two sales channels.

---

### 6. Pinterest API Automation

**Pinterest API v5** supports programmatic pin creation, board management, catalog sync, and analytics.

**Three approaches documented:**

1. **Shopify Pinterest App + Zapier** — easiest, no code, catalog sync + basic creative pin automation
2. **Pipedream Workflows** — low-code, more flexible, conditional logic for board routing and A/B testing
3. **Custom Next.js Integration** — full control, webhook listeners for Shopify product events, multiple pin variations per product, scheduled posting, AI-generated descriptions

**Two content streams:** Catalog pins (automatic via Shopify Pinterest app) for shopping intent + Creative pins (automated via API) for discovery.

---

### 7. Business Systems (Phased)

**Phase 1 (0-100 orders/month):**

- Payment: Shopify Payments (Stripe-powered)
- Receipts: Shopify built-in notifications + Order Printer app
- Shipping: Printful automatic fulfillment + tracking
- CRM: Klaviyo free tier
- Accounting: QuickBooks Online ($20/mo) or Wave (free)

**Phase 2 (100-500 orders/month):**

- Add HubSpot free CRM for customer 360 view
- Evaluate Odoo ERP if managing data across systems becomes painful

**Phase 3 (500+ orders/month):**

- Odoo ERP (open source, free Community edition) for unified CRM/accounting/inventory/sales
- Connected to Shopify via Odoo Shopify Connector
- Advanced Pinterest automation built into Next.js app
- Paid advertising on proven winners

---

### 8. Enterprise Architecture (Saleor Path)

A fully self-hosted alternative stack discussed as a parallel development project:

- **Saleor** (open-source headless commerce) replacing Shopify
- **Next.js** frontend querying Saleor's GraphQL API
- **Docker** containerization for all services
- **Terraform** IaC for cloud infrastructure provisioning
- **Sanity** as headless CMS for marketing content
- **Stripe + PayPal** for payment processing
- **Klaviyo** via webhooks for marketing automation
- **Twilio Segment** as customer data platform
- **Algolia or Elasticsearch** for product search
- **Avalara** for tax compliance
- **Redis** for caching/Celery/sessions
- **Nginx** as reverse proxy
- Full DevOps pipeline via GitHub Actions

**Recommendation:** Build both — launch on Shopify now for revenue, develop Saleor stack in parallel as a learning/portfolio project, migrate when justified.

---

### 9. First Design Batch

30 design concepts organized into 4 collections:

- **Collection 1 — Sarcastic & Everyday Humor** (10 designs): Overthinking Champion, Introvert Battery, Professional Overthinker, Fueled By Coffee, Reply Later, Adulting Review, Dog Person, Plant Parent, Monday Mood, Inner Monologue
- **Collection 2 — Outdoor & Nature** (8 designs): Gone Fishing, Trail Therapy, 3 nature photography prints, Weekend Forecast, Camp More, Local Landmark
- **Collection 3 — Gift & Occasion** (7 designs): Best Dad Joke, Mom Fuel, Retired Life, Teacher Appreciation, Nurse Life, New Homeowner, Grandparent Humor
- **Collection 4 — Hyperlocal & Regional** (5 designs): Local Strong, Local Coordinates, Local Photo Landmark, Local Humor, Beach/Shore Theme

Each concept includes exact text, tone, primary product, font direction, color palette, and target buyer.

---

## Deliverables Created

| File | Contents |
|------|----------|
| `POD_Business_Launch_Plan.docx` | 9-part business plan: pre-launch foundation, marketplace launch, Pinterest engine, offline sales, website build (3 phases), financial overview, master timeline |
| `POD_Design_Batch_Worksheet.xlsx` | 5-tab production workbook: 30 design concepts with specs, listing copy template with examples, export tracker, full tool comparison, 9-session production schedule |
| `saleor_architecture.md` | Enterprise Saleor + Next.js architecture discussion: every module detailed, real costs, phased approach recommendation |

---

## Working Preferences

- Both the business operator and the developer on this project.
- When asking about business/marketing topics: practical and action-oriented.
- When asking about code/architecture: production-quality code with proper error handling.
- Default to the Shopify path for anything revenue-related. Reference the Saleor path only when explicitly asked.
- When suggesting tools or services, always note the cost and whether there's a free tier.
- For design work, Canva Pro is the primary tool.
- Sells at local craft fairs and markets in addition to online.
- Always consider both online and offline sales channels.
