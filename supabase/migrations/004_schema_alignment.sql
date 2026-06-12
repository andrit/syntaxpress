-- ══════════════════════════════════════════════
-- Migration 004: Schema Alignment
-- ══════════════════════════════════════════════
-- Aligns all tables with design/bounded-contexts.md.
-- Drops and recreates tables with correct enum types,
-- column names, and relationships.
--
-- Safe to run on a fresh database (001–003 applied first).
-- There is no production data to preserve — this migration
-- corrects schema drift identified during Phase 0 DDD.

-- ──────────────────────────────────────────────
-- Step 1: Drop tables from migrations 001 and 003
-- (reverse FK order to avoid constraint errors)
-- ──────────────────────────────────────────────

DROP TABLE IF EXISTS run_designs        CASCADE;
DROP TABLE IF EXISTS platform_listings  CASCADE;
DROP TABLE IF EXISTS design_exports     CASCADE;
DROP TABLE IF EXISTS listing_templates  CASCADE;
DROP TABLE IF EXISTS export_specs       CASCADE;
DROP TABLE IF EXISTS designs            CASCADE;
DROP TABLE IF EXISTS runs               CASCADE;

-- ──────────────────────────────────────────────
-- Step 2: Drop old enum types
-- ──────────────────────────────────────────────

DROP TYPE IF EXISTS design_status CASCADE;
DROP TYPE IF EXISTS listing_status CASCADE;
DROP TYPE IF EXISTS platform       CASCADE;
DROP TYPE IF EXISTS run_status     CASCADE;

-- ──────────────────────────────────────────────
-- Step 3: Create corrected enum types
-- ──────────────────────────────────────────────

-- Design status tracks the furthest completed wizard step
CREATE TYPE design_status AS ENUM (
  'intake',     -- step 1 complete (metadata saved)
  'assets',     -- step 2 complete (exports generated)
  'copy',       -- step 3 complete (listing copy finalized)
  'stage',      -- step 4 complete (published or packages ready)
  'complete',   -- step 5 complete (live URLs verified)
  'discarded'   -- removed from pipeline
);

-- Platform enum: the 6 POD/upload destinations
-- Shopify is the storefront (not a listing destination in this context).
-- Etsy API integration is a future phase.
CREATE TYPE platform AS ENUM (
  'printful',
  'printify',
  'redbubble',
  'teepublic',
  'society6',
  'zazzle'
);

-- Run status
CREATE TYPE run_status AS ENUM ('draft', 'in_progress', 'complete');

-- ──────────────────────────────────────────────
-- Step 4: runs — Run Management context
-- ──────────────────────────────────────────────

CREATE TABLE runs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  notes       TEXT,
  status      run_status NOT NULL DEFAULT 'draft',
  created_by  UUID NOT NULL REFERENCES auth.users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_runs_status ON runs(status);
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "runs_select" ON runs FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));
CREATE POLICY "runs_insert" ON runs FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "runs_update" ON runs FOR UPDATE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "runs_delete" ON runs FOR DELETE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role = 'owner'));

CREATE TRIGGER set_updated_at BEFORE UPDATE ON runs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ──────────────────────────────────────────────
-- Step 5: designs — Design Pipeline context (aggregate root)
-- ──────────────────────────────────────────────

CREATE TABLE designs (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id             UUID NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  title              TEXT NOT NULL,
  niche              TEXT NOT NULL DEFAULT '',
  description        TEXT NOT NULL DEFAULT '',
  tags               TEXT[] NOT NULL DEFAULT '{}',
  status             design_status NOT NULL DEFAULT 'intake',
  wizard_step        TEXT NOT NULL DEFAULT 'intake'
                       CHECK (wizard_step IN ('intake', 'assets', 'copy', 'stage', 'verify')),
  source_file        JSONB,
  asset_status       TEXT NOT NULL DEFAULT 'none'
                       CHECK (asset_status IN ('none', 'processing', 'processed', 'error')),
  quality_flags      JSONB NOT NULL DEFAULT '{}',
  processed_assets   JSONB NOT NULL DEFAULT '{}',
  shopify_product_id TEXT,
  created_by         UUID NOT NULL REFERENCES auth.users(id),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_designs_run    ON designs(run_id);
CREATE INDEX idx_designs_status ON designs(status);

ALTER TABLE designs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "designs_select" ON designs FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));
CREATE POLICY "designs_insert" ON designs FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "designs_update" ON designs FOR UPDATE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "designs_delete" ON designs FOR DELETE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role = 'owner'));

CREATE TRIGGER set_updated_at BEFORE UPDATE ON designs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ──────────────────────────────────────────────
-- Step 6: run_designs — linking table (simplified)
-- Step tracking moved to designs.wizard_step/status.
-- ──────────────────────────────────────────────

CREATE TABLE run_designs (
  run_id    UUID NOT NULL REFERENCES runs(id)    ON DELETE CASCADE,
  design_id UUID NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
  added_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (run_id, design_id)
);

CREATE INDEX idx_run_designs_run    ON run_designs(run_id);
CREATE INDEX idx_run_designs_design ON run_designs(design_id);

ALTER TABLE run_designs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "run_designs_select" ON run_designs FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));
CREATE POLICY "run_designs_insert" ON run_designs FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "run_designs_delete" ON run_designs FOR DELETE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));

-- ──────────────────────────────────────────────
-- Step 7: platform_copies — Design Pipeline context
-- Per-platform listing copy for each design.
-- ──────────────────────────────────────────────

CREATE TABLE platform_copies (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  design_id                 UUID NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
  platform                  platform NOT NULL,
  listing_title             TEXT NOT NULL DEFAULT '',
  listing_description       TEXT NOT NULL DEFAULT '',
  tags                      TEXT[] NOT NULL DEFAULT '{}',
  has_unfilled_placeholders BOOLEAN NOT NULL DEFAULT false,
  saved_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(design_id, platform)
);

CREATE INDEX idx_platform_copies_design ON platform_copies(design_id);

ALTER TABLE platform_copies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "platform_copies_select" ON platform_copies FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));
CREATE POLICY "platform_copies_insert" ON platform_copies FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "platform_copies_update" ON platform_copies FOR UPDATE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "platform_copies_delete" ON platform_copies FOR DELETE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role = 'owner'));

-- ──────────────────────────────────────────────
-- Step 8: platform_exports — Design Pipeline context
-- Generated image packages per platform (ZIP or PNG).
-- ──────────────────────────────────────────────

CREATE TABLE platform_exports (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  design_id      UUID NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
  platform       platform NOT NULL,
  storage_path   TEXT NOT NULL,
  export_type    TEXT NOT NULL DEFAULT 'zip'
                   CHECK (export_type IN ('zip', 'png')),
  generated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  download_count INTEGER NOT NULL DEFAULT 0,
  UNIQUE(design_id, platform, export_type)
);

CREATE INDEX idx_platform_exports_design ON platform_exports(design_id);

ALTER TABLE platform_exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "platform_exports_select" ON platform_exports FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));
CREATE POLICY "platform_exports_insert" ON platform_exports FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "platform_exports_update" ON platform_exports FOR UPDATE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "platform_exports_delete" ON platform_exports FOR DELETE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role = 'owner'));

-- ──────────────────────────────────────────────
-- Step 9: printful_variant_maps — Platform Integration context
-- Lookup table: our product variant → Printful variant ID.
-- Seeded from Printful API docs; not user-managed.
-- ──────────────────────────────────────────────

CREATE TABLE printful_variant_maps (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_type        TEXT NOT NULL,
  size                TEXT NOT NULL,
  color               TEXT NOT NULL,
  printful_variant_id TEXT NOT NULL,
  shopify_variant_id  TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(product_type, size, color)
);

CREATE INDEX idx_printful_variant_maps_product ON printful_variant_maps(product_type);

ALTER TABLE printful_variant_maps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "printful_maps_select" ON printful_variant_maps FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));
CREATE POLICY "printful_maps_insert" ON printful_variant_maps FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "printful_maps_update" ON printful_variant_maps FOR UPDATE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "printful_maps_delete" ON printful_variant_maps FOR DELETE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role = 'owner'));

-- ──────────────────────────────────────────────
-- Step 10: copy_templates — Template Library context
-- Platform is nullable: null = template applies to all platforms.
-- ──────────────────────────────────────────────

CREATE TABLE copy_templates (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 TEXT NOT NULL,
  niche                TEXT,
  platform             platform,
  title_template       TEXT NOT NULL DEFAULT '',
  description_template TEXT NOT NULL DEFAULT '',
  tags_template        TEXT NOT NULL DEFAULT '',
  created_by           UUID NOT NULL REFERENCES auth.users(id),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE copy_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "copy_templates_select" ON copy_templates FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));
CREATE POLICY "copy_templates_insert" ON copy_templates FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "copy_templates_update" ON copy_templates FOR UPDATE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "copy_templates_delete" ON copy_templates FOR DELETE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role = 'owner'));

CREATE TRIGGER set_updated_at BEFORE UPDATE ON copy_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ──────────────────────────────────────────────
-- Step 11: export_specs — config table (platform minimums)
-- Recreated with updated platform enum.
-- Dimensions reflect PLATFORM_MINIMUMS from bounded-contexts.md.
-- ──────────────────────────────────────────────

CREATE TABLE export_specs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform     platform NOT NULL,
  product_type TEXT NOT NULL,
  width        INT NOT NULL,
  height       INT NOT NULL,
  format       TEXT NOT NULL DEFAULT 'png',
  label        TEXT NOT NULL,
  is_active    BOOLEAN NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(platform, product_type)
);

ALTER TABLE export_specs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "specs_select" ON export_specs FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));
CREATE POLICY "specs_insert" ON export_specs FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));
CREATE POLICY "specs_update" ON export_specs FOR UPDATE
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')));

INSERT INTO export_specs (platform, product_type, width, height, format, label) VALUES
  ('printful',  'apparel',   4500, 5400, 'png', 'Apparel (4500×5400)'),
  ('printful',  'mug',       4500, 1890, 'png', 'Mug wrap (4500×1890)'),
  ('printful',  'sticker',   3000, 3000, 'png', 'Sticker (3000×3000)'),
  ('printful',  'wall-art',  6000, 6000, 'png', 'Wall art (6000×6000)'),
  ('printify',  'apparel',   4500, 5400, 'png', 'Apparel (4500×5400)'),
  ('printify',  'mug',       4500, 1890, 'png', 'Mug wrap (4500×1890)'),
  ('redbubble', 'default',   7632, 6480, 'png', 'Default (7632×6480)'),
  ('teepublic', 'default',   4200, 4800, 'png', 'Default (4200×4800)'),
  ('society6',  'art-print', 8100, 8100, 'png', 'Art print (8100×8100)'),
  ('society6',  'apparel',   3300, 5100, 'png', 'Apparel (3300×5100)'),
  ('zazzle',    'default',   3000, 3000, 'png', 'Default (3000×3000)')
ON CONFLICT DO NOTHING;
