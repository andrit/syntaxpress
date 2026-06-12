# SyntaxPress Staging Dashboard — Design Specification

## Overview

The staging dashboard is a step-by-step wizard that takes a single design from raw TIFF to fully listed across all platforms. Every design follows the same 5-step process, every time. A persistent status sidebar shows exactly where things stand — which platforms are done, which need attention, and what's next.

The guiding principle: **you enter information once at the top of the funnel, and the system pushes it downstream to every platform in the right format.** You only intervene to tweak, not to re-enter.

---

## Layout Structure

```
┌──────────────────────────────────────────────────────────────────────┐
│  Admin Sidebar (60px)  │  Main Content Area                         │
│  ───────────────────── │  ┌────────────────────────────────────────┐ │
│  Dashboard             │  │  Wizard Steps (top bar)                │ │
│  Designs ← (active)    │  │  ① Intake → ② Assets → ③ Copy →      │ │
│  Social (future)       │  │  ④ Stage → ⑤ Verify                   │ │
│  ...                   │  ├────────────────────────────────────────┤ │
│                        │  │                                        │ │
│                        │  │  Current Step Content                  │ │
│                        │  │  (changes per step)                    │ │
│                        │  │                                        │ │
│                        │  │                                        │ │
│                        │  │                                        │ │
│                        │  ├────────────────────────────────────────┤ │
│                        │  │  Platform Status Bar (persistent)      │ │
│                        │  │  ┌──────┬──────┬──────┬──────┬──────┐ │ │
│                        │  │  │Shopfy│ Etsy │RedBub│TeePub│Soc6  │ │ │
│                        │  │  │  ✓   │  ✓   │  ◻   │  ◻   │  ◻  │ │ │
│                        │  │  └──────┴──────┴──────┴──────┴──────┘ │ │
│                        │  └────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
```

The **wizard step bar** across the top shows all 5 steps. Completed steps have a checkmark, the current step is highlighted, and future steps are dimmed. You can click back to any completed step to review or edit, but you can't skip forward past an incomplete step.

The **platform status bar** is pinned to the bottom of every step. It shows all target platforms as small cards with status indicators:

- `◻` Not started — no assets or copy generated yet
- `◑` In progress — assets generated but copy not ready, or copy ready but not uploaded
- `✓` Published — live on the platform with a link
- `⚠` Needs attention — something failed or was rejected

Clicking a platform card in the status bar scrolls/focuses to that platform's section in the current step.

---

## Step 1: Intake

**Purpose:** Capture the design source file and all metadata that drives everything downstream.

### Fields

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| Design Title | Text | Yes | The canonical name. Used as the base for all listing titles. |
| Source File | File upload (TIFF) | Yes | High-res source. Stored in Supabase Storage `design-assets/{slug}/source.tiff` |
| Collection | Dropdown | Yes | Sarcastic Humor, Outdoor/Nature, Gift/Occasion, Hyperlocal/Long Island, or custom |
| Target Who | Multi-tag input | Yes | Who is this for? (e.g. "programmers", "dads", "hikers", "coworkers") |
| Target What | Multi-tag input | Yes | What products? (e.g. "t-shirt", "mug", "sticker", "wall-art") |
| Target When | Multi-tag input | No | What occasions? (e.g. "birthday", "christmas", "fathers-day", "just-because") |
| Description | Textarea | No | A short description of the design concept — feeds into listing descriptions |
| Tags | Multi-tag input | No | General tags for searchability. Platform-specific tags generated in Step 3. |

### Behavior

- **Slug auto-generation:** As you type the title, a slug preview updates below in real-time (`sarcasm-loading-please-wait`). You can override it.
- **Collection management:** A "+" button next to the dropdown lets you create a new collection inline without leaving the wizard.
- **File validation:** On upload, the system checks the TIFF for minimum resolution (300 DPI, minimum 4500px on the longest edge — the largest platform requirement). If the file is too small, a warning appears with the specific platform requirements it won't satisfy.
- **Draft auto-save:** Every field change auto-saves to Supabase so you never lose work. The design status stays "draft" until you explicitly advance to Step 2.

### UI Details

- Clean single-column form, nothing side-by-side (consistency > density)
- Tag inputs use a chip/pill interface — type and press Enter to add, click × to remove
- File upload has a large drop zone with drag-and-drop support
- "Continue to Assets →" button at the bottom, disabled until required fields are filled

---

## Step 2: Asset Generation

**Purpose:** Turn the single source TIFF into every platform-specific export, automatically.

### What happens when you arrive at this step

The system kicks off a server-side job (using Sharp in a Vercel serverless function or Supabase Edge Function) that:

1. Reads the source TIFF from storage
2. Generates platform-specific exports based on the product types selected in Step 1
3. Stores each export in Supabase Storage under `design-assets/{slug}/exports/`
4. Records each export in the `design_exports` table

### Platform Export Specs

The dashboard maintains a configuration table of export specs per platform per product type:

| Platform | Product | Width | Height | Format | Notes |
|----------|---------|-------|--------|--------|-------|
| Shopify/Printful | T-Shirt | 4500 | 5400 | PNG | Printful DTG spec |
| Shopify/Printful | Mug (11oz) | 4500 | 1890 | PNG | Wraparound template |
| Shopify/Printful | Sticker | 3000 | 3000 | PNG | Die-cut square |
| Shopify/Printful | Poster (18×24) | 5400 | 7200 | PNG | 300 DPI |
| Etsy | Listing Image | 2700 | 2025 | JPG | 4:3 ratio for search grid |
| Etsy | Mockup | 2000 | 2000 | JPG | Product on white bg |
| Redbubble | Default | 4500 | 5400 | PNG | Works for most products |
| TeePublic | Default | 4500 | 5400 | PNG | Same as Redbubble |
| Society6 | Art Print | 6500 | 6500 | PNG | Largest requirement |
| Society6 | T-Shirt | 3300 | 5100 | PNG | Different from others |

This spec table is editable from a settings page — when platforms change their requirements, you update the spec once and all future designs use the new sizes.

### UI: Asset Review Grid

After generation completes, you see a grid of all exports grouped by platform:

```
┌─────────────────────────────────────────────────┐
│  Shopify / Printful                              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐        │
│  │          │ │          │ │          │        │
│  │ T-Shirt  │ │   Mug    │ │ Sticker  │        │
│  │ 4500×5400│ │ 4500×1890│ │ 3000×3000│        │
│  │    ✓     │ │    ✓     │ │    ✓     │        │
│  └──────────┘ └──────────┘ └──────────┘        │
│                                                  │
│  Redbubble                                       │
│  ┌──────────┐                                    │
│  │          │                                    │
│  │ Default  │                                    │
│  │ 4500×5400│                                    │
│  │    ✓     │                                    │
│  └──────────┘                                    │
│  ... (TeePublic, Society6, Etsy)                 │
└─────────────────────────────────────────────────┘
```

Each card shows:
- A thumbnail preview of the export
- Dimensions and format
- Status indicator (✓ generated, ⚠ needs manual crop, ✕ source too small)
- A "Download" link for the individual file
- A "Re-crop" button that opens a simple crop tool for repositioning the design within the canvas

### Behavior

- **Selective generation:** Only generates exports for the product types selected in Step 1 (Target What). If you selected "t-shirt" and "mug" but not "wall-art", poster exports are skipped.
- **Smart cropping:** The system uses center-crop by default. For designs that are text-heavy (most of SyntaxPress), center-crop is usually correct. The re-crop tool lets you adjust for edge cases.
- **Bulk download:** A "Download All" button at the top zips every export for the current design — useful if you want a local backup.
- **Progress indicator:** Since TIFF processing can take a few seconds, a progress bar shows each export being generated.

---

## Step 3: Listing Copy

**Purpose:** Generate platform-specific listing titles, descriptions, and tags from your base copy, using pre-built templates.

### How templates work

You define templates once (in a Settings > Templates page). Each template has platform-specific placeholders:

**Template structure:**

```
Template Name: "Standard Funny Tee"
Platform: Etsy
Title Template:
  "{{title}} Shirt | Funny {{who}} Gift | {{collection}} Tee | {{when}} Present"

Description Template:
  "Looking for a gift for the {{who}} in your life? This {{title}} shirt
   is the perfect {{when}} present. Printed on premium soft cotton,
   this design from our {{collection}} collection is guaranteed to
   get a laugh.

   • Premium ringspun cotton
   • Available in multiple sizes
   • Machine washable
   • Printed with eco-friendly inks

   {{description}}"

Tag Template:
  "{{title}}, funny {{who}} shirt, {{who}} gift, {{when}} gift,
   {{collection}} tee, sarcastic shirt, funny tshirt, gift for {{who}},
   {{who}} tshirt, humor tee, {{tags}}"
```

You'd create one of these for each combination of platform × product type × collection style that you use regularly. Over time you build a library. For a new design, you pick which template to apply and the system fills everything in.

### The Copy Step UI

When you arrive at Step 3, the system has already applied your default template per platform. You see a tabbed interface — one tab per platform:

```
┌─────────────────────────────────────────────────────────┐
│  [Shopify] [Etsy] [Redbubble] [TeePublic] [Society6]   │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  Template: Standard Funny Tee (Etsy) ▼  [Change]        │
│                                                          │
│  Title                                                   │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ Sarcasm Loading Shirt | Funny Programmer Gift |    │ │
│  │ Sarcastic Humor Tee | Coworker Present             │ │
│  └─────────────────────────────────────────────────────┘ │
│  Characters: 87 / 140 ✓                                  │
│                                                          │
│  Description                                             │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ Looking for a gift for the programmer in your life? │ │
│  │ This Sarcasm Loading shirt is the perfect coworker  │ │
│  │ present. Printed on premium soft cotton, this...    │ │
│  └─────────────────────────────────────────────────────┘ │
│  Characters: 423 / 1000 ✓                                │
│                                                          │
│  Tags                                                    │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ [sarcasm loading] [funny programmer shirt] [×]     │ │
│  │ [programmer gift] [coworker present] [sarcastic]   │ │
│  │ [humor tee] [gift for programmer] [×] ...          │ │
│  └─────────────────────────────────────────────────────┘ │
│  Tags: 11 / 13 ✓                                        │
│                                                          │
│  [✓ Mark as Ready]                [Reset to Template]    │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

### Key behaviors

- **Character counters** are platform-aware: Etsy titles max at 140, Redbubble at 150, etc. The counter turns red when you're over the limit.
- **Tag counters** are platform-aware: Etsy allows 13 tags, others have different limits. Duplicate tags across platforms are fine (expected, even).
- **Edit everything:** The template fills in a starting point, but every field is a live editable text input. Your edits are saved immediately. The template is just the starting gun.
- **"Mark as Ready" per platform:** Each platform tab has its own readiness toggle. You can mark Etsy as ready while still tweaking Redbubble. The platform status bar at the bottom updates in real-time.
- **"Reset to Template"** re-applies the template from scratch, wiping your manual edits for that platform. Confirmation dialog first.
- **Cross-platform copy:** A "Copy title to all platforms" button takes the current platform's title and pastes it into every other platform's title field. Same for description. Useful when the copy is nearly identical.

### Template Management (Settings Page)

Accessible from Settings > Listing Templates. This is where you create and edit your template library:

- **Create template:** Pick a platform, a product type, and optionally a collection. Write the title/description/tag templates with `{{placeholder}}` syntax.
- **Available placeholders:** `{{title}}`, `{{description}}`, `{{collection}}`, `{{who}}` (first target_who), `{{who_list}}` (comma-joined), `{{what}}`, `{{when}}`, `{{when_list}}`, `{{tags}}` (comma-joined base tags), `{{slug}}`
- **Default template per platform:** One template per platform can be marked as the default. When a new design reaches Step 3, the default template is auto-applied.
- **Clone template:** Duplicate an existing template to create a variant (e.g. clone "Standard Funny Tee (Etsy)" to create "Holiday Funny Tee (Etsy)" with seasonal copy).

---

## Step 4: Stage & Publish

**Purpose:** Push listings to platforms that have APIs, and prepare upload-ready packages for platforms that don't.

### Two modes per platform

**API Platforms (Shopify, Etsy):**

A "Publish to Shopify" / "Publish to Etsy" button triggers a server action that:
1. Creates the product/listing via the platform API
2. Uploads the corresponding asset images
3. Sets pricing, categories, and metadata
4. Returns the external listing ID and URL
5. Updates the `platform_listings` record with status "published"

The card shows a loading state during publishing, then flips to a success state with the live URL. If it fails, the error message is shown inline with a "Retry" button.

**Manual Platforms (Redbubble, TeePublic, Society6):**

A staging card that assembles everything you need into a copy-ready format:

```
┌───────────────────────────────────────────────────┐
│  Redbubble                              [◑ Staged] │
│  ─────────────────────────────────────────────────  │
│                                                     │
│  Title                                              │
│  Sarcasm Loading Please Wait Funny Programmer...    │
│                                     [📋 Copy]       │
│                                                     │
│  Description                                        │
│  Looking for a gift for the programmer in your...   │
│                                     [📋 Copy]       │
│                                                     │
│  Tags                                               │
│  sarcasm, loading, programmer, funny, gift, tee,    │
│  humor, coworker, tech, sarcastic, ...              │
│                                     [📋 Copy]       │
│                                                     │
│  Assets                                             │
│  ┌──────────┐                                       │
│  │          │  redbubble-4500x5400.png              │
│  │  thumb   │  4500 × 5400 · 12.3 MB               │
│  │          │  [⬇ Download]                         │
│  └──────────┘                                       │
│                                                     │
│  [📋 Copy All to Clipboard]                         │
│  [Open Redbubble Upload Page ↗]                     │
│                                                     │
└───────────────────────────────────────────────────┘
```

Each "Copy" button copies that specific field to the clipboard with a brief "Copied!" confirmation toast. "Copy All" copies a formatted block with title, description, and tags separated by clear headers. "Open Upload Page" links directly to the platform's product upload page.

### Behavior

- Platforms are shown in a consistent order: Shopify first (primary), then Etsy, Redbubble, TeePublic, Society6
- API publishing is non-blocking — you can start the Shopify publish and immediately move to copying Redbubble while Shopify processes
- The platform status bar updates in real-time as things publish or get staged

---

## Step 5: Verify

**Purpose:** Confirm that every platform listing is live, link back to the external URLs, and mark the design as fully published.

### UI

A checklist of all target platforms. For API-published platforms, the URL is already filled in. For manual platforms, you paste the live URL:

```
┌───────────────────────────────────────────────────────────┐
│  Platform Verification                                     │
│  ───────────────────────────────────────────────────────── │
│                                                            │
│  ✓ Shopify    https://syntaxpress.com/products/sarcasm..  │
│               Published 2 minutes ago                      │
│                                                            │
│  ✓ Etsy       https://etsy.com/listing/123456789          │
│               Published 2 minutes ago                      │
│                                                            │
│  ◻ Redbubble  [Paste live URL here________________]       │
│               [✓ Mark as Published]                        │
│                                                            │
│  ◻ TeePublic  [Paste live URL here________________]       │
│               [✓ Mark as Published]                        │
│                                                            │
│  ◻ Society6   [Paste live URL here________________]       │
│               [✓ Mark as Published]                        │
│                                                            │
│  ───────────────────────────────────────────────────────── │
│  3 of 5 platforms published                                │
│                                                            │
│  [Mark Design as Complete]  ← enabled when all verified    │
│  [Skip remaining platforms] ← marks design as published    │
│                               with a note about which      │
│                               platforms were skipped       │
│                                                            │
└───────────────────────────────────────────────────────────┘
```

### Behavior

- Pasting a URL and clicking "Mark as Published" records the URL and timestamp in `platform_listings`
- "Mark Design as Complete" sets the design status to "published" and returns you to the designs list
- "Skip remaining platforms" lets you publish to only some platforms without being blocked. The design is still marked "published" but the skipped platforms show as "skipped" in the status bar
- After completion, the design card on the designs list shows a row of platform icons with green/gray states

---

## Designs List View (Entry Point)

The main `/admin/designs` page becomes the launch pad. It shows all designs in a table with:

| Column | Content |
|--------|---------|
| Thumbnail | Small preview of source file |
| Title | Design title + slug |
| Collection | Collection name |
| Step | Current wizard step (Intake, Assets, Copy, Stage, Verify) |
| Platforms | Icon row showing status per platform |
| Created | Date |

Clicking a design opens the wizard at whatever step that design is currently on.

A "New Design" button starts the wizard at Step 1.

Filter/sort by: status, collection, step, date range.

---

## Data Model Additions

Beyond the tables already created, the staging dashboard needs:

### `listing_templates` table

```sql
CREATE TABLE listing_templates (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  platform    platform NOT NULL,
  product_type TEXT,
  collection  TEXT,
  is_default  BOOLEAN NOT NULL DEFAULT false,
  title_template       TEXT NOT NULL,
  description_template  TEXT NOT NULL,
  tag_template          TEXT NOT NULL,
  created_by  UUID NOT NULL REFERENCES auth.users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  UNIQUE(name, platform)
);
```

### `export_specs` table

```sql
CREATE TABLE export_specs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform    platform NOT NULL,
  product_type TEXT NOT NULL,
  width       INT NOT NULL,
  height      INT NOT NULL,
  format      TEXT NOT NULL DEFAULT 'png',
  label       TEXT NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  
  UNIQUE(platform, product_type)
);
```

### `designs` table additions

Add a `current_step` column to the existing designs table:

```sql
ALTER TABLE designs ADD COLUMN current_step INT NOT NULL DEFAULT 1
  CHECK (current_step BETWEEN 1 AND 5);
```

---

## State Machine

Each design follows this state machine:

```
draft (Step 1: Intake)
  │
  ▼  [all required fields filled, source file uploaded]
assets_pending (Step 2: generating exports)
  │
  ▼  [all exports generated and reviewed]
copy_pending (Step 3: listing copy)
  │
  ▼  [at least one platform marked "ready"]
staged (Step 4: publishing / staging)
  │
  ▼  [at least one platform published or staged]
verifying (Step 5: URL verification)
  │
  ▼  [all target platforms verified OR explicitly skipped]
published
```

Backward transitions are always allowed (you can go back to edit copy after staging). Forward transitions require completing the current step's requirements.

---

## Settings Pages

### Settings > Export Specs

Table of all platform export specifications. Add, edit, deactivate specs. When a spec is changed, it only affects future designs — existing exports are not regenerated automatically (but a "Regenerate" button is available per-design).

### Settings > Listing Templates

CRUD interface for listing copy templates. Create, clone, edit, delete. Set defaults per platform.

### Settings > Platform Connections

Status and configuration for each platform integration:
- **Shopify:** Connection status, store URL, API token (masked). Test connection button.
- **Etsy:** OAuth connection flow. Connected account info. Reconnect button.
- **Redbubble:** No API — shows "Manual upload" with a link to their upload page.
- **TeePublic:** Same as Redbubble.
- **Society6:** Same as Redbubble.

---

## Future Phase Hooks

The wizard is designed to be extensible. Future phases add steps or sidebar panels without changing the core flow:

- **Phase 2 (Social):** After Step 5, a "Promote" step appears that generates and schedules social media content for the newly published design.
- **Phase 3 (Email):** A "Notify" action in Step 5 triggers a new-drop email to the subscriber list.
- **Phase 6 (Craft Fairs):** A "Pre-Print" action in Step 4 generates a gang sheet layout entry for designs earmarked for in-person sales.

These plug in as optional post-publish actions, not mandatory wizard steps. The 5-step core flow stays clean.

---

## Technical Implementation Notes

### Image Processing

All TIFF → PNG/JPG conversion and resizing happens server-side using **Sharp** (Node.js). Sharp handles TIFF natively, runs in Vercel serverless functions, and is extremely fast (sub-second for most resizes).

Processing pipeline per export:
1. Load source TIFF into Sharp
2. Resize to target dimensions (contain or cover mode depending on product type)
3. Convert to target format (PNG for transparency-needed exports, JPG for listing images)
4. Optimize (strip metadata, compress)
5. Upload to Supabase Storage
6. Record in `design_exports` table

### Clipboard API

The "Copy" buttons use the Clipboard API (`navigator.clipboard.writeText()`). A small toast notification confirms each copy. For the "Copy All" button, the text is formatted as:

```
TITLE:
Sarcasm Loading Please Wait Funny Programmer Shirt

DESCRIPTION:
Looking for a gift for the programmer in your life?...

TAGS:
sarcasm, loading, programmer, funny, gift, humor...
```

### Template Engine

Simple string interpolation — no need for a full template engine. The `{{placeholder}}` syntax is replaced with values from the design record at render time:

```typescript
function applyTemplate(template: string, design: Design): string {
  const replacements: Record<string, string> = {
    '{{title}}': design.title,
    '{{description}}': design.description ?? '',
    '{{collection}}': design.collection ?? '',
    '{{who}}': design.target_who[0] ?? '',
    '{{who_list}}': design.target_who.join(', '),
    '{{what}}': design.target_what[0] ?? '',
    '{{when}}': design.target_when[0] ?? '',
    '{{when_list}}': design.target_when.join(', '),
    '{{tags}}': design.tags.join(', '),
    '{{slug}}': design.slug,
  };

  return Object.entries(replacements).reduce(
    (result, [placeholder, value]) => result.replaceAll(placeholder, value),
    template
  );
}
```

### Auto-Save

All form fields debounce-save to Supabase (300ms debounce). A subtle "Saved" indicator appears in the top-right corner after each save. If the save fails (network issue), a persistent "Unsaved changes" warning appears with a "Retry" button.

---

## Addendum: Bulk Import Flow

### Upload Interface

The "New Run" page offers two modes:

**Manual mode:** Fill in run name, description, and target platforms. Then add designs one at a time through the wizard.

**Import mode:** Upload two files:
1. **Batch worksheet (.xlsx)** — your design metadata and listing copy spreadsheet
2. **Design files (.zip)** — source TIFFs/PNGs referenced by the spreadsheet

The spreadsheet alone is also accepted — you add design files per-design during Step 1 (Intake).

### Sheet Detection

The parser detects sheets by **header structure, not by name**. It scans each sheet's first row for column headers matching known patterns:

- **Design Batch sheet**: detected if headers include "Design Name" (required) plus any of: Text/Saying, Tone, Primary Product, Font Direction, Color Palette, Target Buyer, Filename Pattern, Notes
- **Listing Copy sheet**: detected if headers include "Design Name" plus any of: Etsy Title, Description, Tags, Redbubble Title

**All other sheets are ignored.** You can have as many extra sheets (brainstorming, pricing, mood boards, tool comparisons, schedules) as you want.

### Column Mapping

Headers are matched case-insensitively with regex patterns. For example, "DESIGN NAME", "Design Name", and "design_name" all map to the same internal field. If auto-detection fails, a manual mapping screen lets you assign columns to fields.

### File Matching

Design source files are matched to spreadsheet rows using three strategies in priority order:

1. **Exact slug match**: Slugify the design name (e.g., "Overthinking Champion" → `overthinking-champion`) and look for a file starting with that slug
2. **Pattern match**: Use the "Filename Pattern" column from the Export Tracker sheet, replacing `[platform]` and `[size]` wildcards
3. **Fuzzy match**: Levenshtein distance with >60% similarity threshold. Flagged for user confirmation.

Files are consumed — once matched to a design, they can't match another. Unmatched designs are imported without a source file (they start at Step 1).

### Import Preview

Before creating the run, the user sees a review table showing:
- Each design name
- Matched file (with match type indicator: exact ✓, fuzzy ⚠, none ✕)
- Whether listing copy was found
- Which wizard step the design will start at (Step 2 if file + metadata complete, Step 1 otherwise)
- Summary counts: X matched, Y fuzzy, Z unmatched, W have listing copy

The user can fix fuzzy matches, exclude designs, or re-upload files before confirming.

### Smart Step Skipping

Designs with complete metadata from the spreadsheet skip Step 1 (Intake). Designs with both a matched file and listing copy from the Listing Copy sheet start at Step 2 (Assets). The wizard adapts — you don't re-enter data that's already in the spreadsheet.

### Template Download

A "Download Template" button exports a blank `.xlsx` in the expected format, pre-populated with column headers and one example row. This ensures the spreadsheet format stays compatible even if you create batches outside the dashboard.
