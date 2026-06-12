import { z } from 'zod';

// ──────────────────────────────────────────────
// Shared enums — must match database.ts and migration 004
// ──────────────────────────────────────────────

export const designStatusEnum = z.enum(['intake', 'assets', 'copy', 'stage', 'complete', 'discarded']);
export const wizardStepEnum   = z.enum(['intake', 'assets', 'copy', 'stage', 'verify']);
export const assetStatusEnum  = z.enum(['none', 'processing', 'processed', 'error']);
export const platformEnum     = z.enum(['printful', 'printify', 'redbubble', 'teepublic', 'society6', 'zazzle']);
export const adminRoleEnum    = z.enum(['owner', 'editor', 'viewer']);
export const runStatusEnum    = z.enum(['draft', 'in_progress', 'complete']);
export const exportTypeEnum   = z.enum(['zip', 'png']);

// ──────────────────────────────────────────────
// Auth
// ──────────────────────────────────────────────

export const loginSchema = z.object({
  email:    z.string().email('Valid email required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export type LoginInput = z.infer<typeof loginSchema>;

// ──────────────────────────────────────────────
// Design
// ──────────────────────────────────────────────

export const createDesignSchema = z.object({
  run_id:      z.string().uuid('run_id must be a valid UUID'),
  title:       z.string().min(1, 'Title is required').max(200),
  niche:       z.string().max(100).default(''),
  description: z.string().max(2000).default(''),
  tags:        z.array(z.string().max(50)).max(30).default([]),
});

export const updateDesignSchema = z.object({
  title:              z.string().min(1).max(200).optional(),
  niche:              z.string().max(100).optional(),
  description:        z.string().max(2000).optional(),
  tags:               z.array(z.string().max(50)).max(30).optional(),
  status:             designStatusEnum.optional(),
  wizard_step:        wizardStepEnum.optional(),
  asset_status:       assetStatusEnum.optional(),
  shopify_product_id: z.string().nullable().optional(),
});

export type CreateDesignInput = z.infer<typeof createDesignSchema>;
export type UpdateDesignInput = z.infer<typeof updateDesignSchema>;

// ──────────────────────────────────────────────
// Run
// ──────────────────────────────────────────────

export const createRunSchema = z.object({
  name:  z.string().min(1, 'Run name is required').max(200),
  notes: z.string().max(2000).nullable().optional(),
});

export const updateRunSchema = createRunSchema.partial().extend({
  status: runStatusEnum.optional(),
});

export type CreateRunInput = z.infer<typeof createRunSchema>;
export type UpdateRunInput = z.infer<typeof updateRunSchema>;

// ──────────────────────────────────────────────
// Platform Copy
// ──────────────────────────────────────────────

export const createPlatformCopySchema = z.object({
  design_id:                 z.string().uuid(),
  platform:                  platformEnum,
  listing_title:             z.string().max(300).default(''),
  listing_description:       z.string().max(5000).default(''),
  tags:                      z.array(z.string().max(50)).max(30).default([]),
  has_unfilled_placeholders: z.boolean().default(false),
});

export const updatePlatformCopySchema = createPlatformCopySchema
  .omit({ design_id: true, platform: true })
  .partial();

export type CreatePlatformCopyInput = z.infer<typeof createPlatformCopySchema>;
export type UpdatePlatformCopyInput = z.infer<typeof updatePlatformCopySchema>;

// ──────────────────────────────────────────────
// Platform Export
// ──────────────────────────────────────────────

export const createPlatformExportSchema = z.object({
  design_id:    z.string().uuid(),
  platform:     platformEnum,
  storage_path: z.string().min(1, 'Storage path is required'),
  export_type:  exportTypeEnum.default('zip'),
});

export type CreatePlatformExportInput = z.infer<typeof createPlatformExportSchema>;

// ──────────────────────────────────────────────
// Copy Template
// ──────────────────────────────────────────────

export const createCopyTemplateSchema = z.object({
  name:                 z.string().min(1).max(200),
  niche:                z.string().max(100).nullable().optional(),
  platform:             platformEnum.nullable().optional(),
  title_template:       z.string().max(500).default(''),
  description_template: z.string().max(5000).default(''),
  tags_template:        z.string().max(2000).default(''),
});

export const updateCopyTemplateSchema = createCopyTemplateSchema.partial();

export type CreateCopyTemplateInput = z.infer<typeof createCopyTemplateSchema>;
export type UpdateCopyTemplateInput = z.infer<typeof updateCopyTemplateSchema>;

// ──────────────────────────────────────────────
// Import — parsed spreadsheet row
// ──────────────────────────────────────────────

export const importedDesignRowSchema = z.object({
  design_name:      z.string().min(1),
  text_saying:      z.string().optional(),
  tone:             z.string().optional(),
  primary_product:  z.string().optional(),
  font_direction:   z.string().optional(),
  color_palette:    z.string().optional(),
  target_buyer:     z.string().optional(),
  filename_pattern: z.string().optional(),
  notes:            z.string().optional(),
  // Listing copy (optional — from Listing Copy sheet)
  etsy_title:        z.string().optional(),
  etsy_description:  z.string().optional(),
  etsy_tags:         z.string().optional(),
  redbubble_title:   z.string().optional(),
});

export type ImportedDesignRow = z.infer<typeof importedDesignRowSchema>;
