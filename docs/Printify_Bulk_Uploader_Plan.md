# Printify Bulk Uploader — Build Plan

## Overview

A standalone Fastify + TypeScript microservice for bulk product creation via the Printify API. Takes a batch of design images, applies them to product templates (blueprints), sets variants/pricing, and publishes. Integrates into the SyntaxPress admin dashboard as a publish target in Step 4 (Stage).

## Why Separate from Next.js?

Printify bulk operations involve large image uploads and rate-limited sequential API calls that don't fit in serverless function time limits. A long-lived Fastify process handles queuing, retry, and backoff natively. Deployable on Railway, Fly.io, or VPS alongside the Vercel app.

## Printify API Concepts

- **Blueprint**: Product template (e.g., "Gildan 5000 Classic Tee"), identified by `blueprint_id`
- **Print Provider**: Printer that fulfills the blueprint, identified by `print_provider_id`
- **Variant**: Color/size combo, identified by `variant_id`
- **Print Area**: Where artwork goes (front, back), with image placeholders
- **Template Product**: Build one product manually, clone it programmatically

### Key Endpoints

```
GET  /v1/shops.json                                    # List shops
GET  /v1/shops/{id}/products/{id}.json                 # Inspect template
POST /v1/uploads/images.json                           # Upload artwork
POST /v1/shops/{id}/products.json                      # Create product
POST /v1/shops/{id}/products/{id}/publish.json         # Publish
GET  /v1/catalog/blueprints.json                       # List blueprints
GET  /v1/catalog/blueprints/{id}/print_providers/{id}/variants.json
```

Rate limits: ~120 req/min per account. Image uploads are slower. Build in exponential backoff.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 20+ |
| Framework | Fastify 5 |
| Validation | Zod |
| HTTP Client | undici (built-in) |
| Queue | BullMQ + Redis (or in-memory) |
| Image Processing | Sharp |
| Testing | Vitest |
| Logging | Pino (built into Fastify) |

## Architecture

```
Fastify Server
├── Routes
│   ├── POST /batch/create      ← Start bulk job
│   ├── GET  /batch/:id         ← Check status
│   ├── GET  /batch/:id/results ← Per-design results
│   ├── POST /template/inspect  ← Read template product
│   └── GET  /health
├── Services
│   ├── PrintifyClient          (API wrapper + auth + retry)
│   ├── TemplateService         (inspect + clone config)
│   ├── ImageService            (resize + upload)
│   ├── ProductService          (create + publish)
│   └── BatchService            (orchestrate bulk ops)
└── Queue
    ├── image-upload             (parallel, rate-limited)
    ├── product-create           (sequential)
    └── product-publish          (after create)
```

## Data Flow

```
Input:
  template_product_id + designs[] + options

Process (per design):
  1. Upload image    → POST /v1/uploads/images.json → image_id
  2. Create product  → POST /v1/shops/{id}/products.json (clone template + new image)
  3. Publish         → POST /v1/shops/{id}/products/{id}/publish.json

Output:
  { created: 28, failed: 2, results: [...] }
```

## Phased Build

### Phase 1 (Week 1): Core client
- Fastify scaffold, health check
- PrintifyClient with auth, rate limiting, retry
- TemplateService — fetch and inspect template products
- Zod schemas for all API shapes
- Config validation

### Phase 2 (Week 2): Single product creation
- ImageService — resize with Sharp, upload via base64 or URL
- ProductService — create from template + publish
- Single endpoint: `POST /product/create`

### Phase 3 (Week 3): Batch processing
- BatchService — queue-based multi-product orchestration
- Progress tracking: pending → uploading → creating → publishing → done/failed
- Batch endpoints with status polling
- Error recovery (skip failures, continue batch)

### Phase 4 (Week 4): Dashboard integration
- Add `printify` as platform in staging dashboard
- Step 4 (Stage) calls this service
- Step 5 (Verify) shows Printify URLs

## Directory Structure

```
printify-uploader/
├── src/
│   ├── server.ts
│   ├── config.ts
│   ├── routes/       (health, batch, product, template, catalog)
│   ├── services/     (printify-client, template, image, product, batch)
│   ├── schemas/      (printify API shapes, request schemas)
│   └── types/
├── __tests__/
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── .env.example
```

## Gang Sheet Integration

The gang sheet processor (Adobe Illustrator ExtendScript) outputs print-ready PNGs. These feed directly into this uploader:

```
Gang Sheet (.ai) → ExtendScript → PNGs → Printify Uploader → Live DTF products
```

The admin dashboard's "Craft Fair Prep" section will connect both tools: select designs → generate gang sheet layout → process in Illustrator → bulk upload to Printify.

## Note: Gang Sheet Processor

A separate project is being added to this repository that automates the processing of Adobe Illustrator-based gang sheets into print-ready PNG files for Printify, in bulk, using ExtendScript .jsx files. This tooling runs inside Illustrator's scripting environment and outputs individual design PNGs extracted from gang sheet layouts. The output directory feeds into the Printify bulk uploader pipeline.

This project, the Printify uploader, and the design processing pipeline will all be accessible from the SyntaxPress admin dashboard, creating a unified production workflow from design creation through to print-ready product fulfillment.
