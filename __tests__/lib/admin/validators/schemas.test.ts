import { describe, it, expect } from 'vitest';
import {
  loginSchema,
  createDesignSchema,
  updateDesignSchema,
  createRunSchema,
  createPlatformCopySchema,
  createPlatformExportSchema,
  createCopyTemplateSchema,
} from '@/lib/admin/validators/schemas';

const VALID_UUID = '550e8400-e29b-41d4-a716-446655440000';

describe('loginSchema', () => {
  it('accepts valid credentials', () => {
    expect(loginSchema.safeParse({ email: 'admin@syntaxpress.shop', password: 'securepass123' }).success).toBe(true);
  });

  it('rejects invalid email', () => {
    expect(loginSchema.safeParse({ email: 'not-an-email', password: 'securepass123' }).success).toBe(false);
  });

  it('rejects short password', () => {
    expect(loginSchema.safeParse({ email: 'admin@syntaxpress.shop', password: 'short' }).success).toBe(false);
  });

  it('rejects empty fields', () => {
    expect(loginSchema.safeParse({}).success).toBe(false);
    expect(loginSchema.safeParse({ email: '', password: '' }).success).toBe(false);
  });
});

describe('createDesignSchema', () => {
  const validDesign = {
    run_id: VALID_UUID,
    title:  'Sarcasm Loading',
  };

  it('accepts minimal valid input', () => {
    const result = createDesignSchema.safeParse(validDesign);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.tags).toEqual([]);
      expect(result.data.niche).toBe('');
      expect(result.data.description).toBe('');
    }
  });

  it('accepts full valid input', () => {
    const result = createDesignSchema.safeParse({
      ...validDesign,
      niche:       'camping',
      description: 'A loading bar for sarcasm',
      tags:        ['sarcasm', 'funny', 'tech'],
    });
    expect(result.success).toBe(true);
  });

  it('rejects empty title', () => {
    expect(createDesignSchema.safeParse({ ...validDesign, title: '' }).success).toBe(false);
  });

  it('rejects missing run_id', () => {
    expect(createDesignSchema.safeParse({ title: 'Test' }).success).toBe(false);
  });

  it('rejects non-uuid run_id', () => {
    expect(createDesignSchema.safeParse({ ...validDesign, run_id: 'not-a-uuid' }).success).toBe(false);
  });

  it('rejects too many tags', () => {
    const result = createDesignSchema.safeParse({
      ...validDesign,
      tags: Array.from({ length: 31 }, (_, i) => `tag-${i}`),
    });
    expect(result.success).toBe(false);
  });
});

describe('updateDesignSchema', () => {
  it('accepts partial updates', () => {
    expect(updateDesignSchema.safeParse({ title: 'New Title' }).success).toBe(true);
    expect(updateDesignSchema.safeParse({ status: 'complete' }).success).toBe(true);
    expect(updateDesignSchema.safeParse({ wizard_step: 'assets' }).success).toBe(true);
    expect(updateDesignSchema.safeParse({ asset_status: 'processed' }).success).toBe(true);
    expect(updateDesignSchema.safeParse({}).success).toBe(true);
  });

  it('rejects invalid status', () => {
    expect(updateDesignSchema.safeParse({ status: 'published' }).success).toBe(false);
    expect(updateDesignSchema.safeParse({ status: 'draft' }).success).toBe(false);
  });

  it('rejects invalid wizard_step', () => {
    expect(updateDesignSchema.safeParse({ wizard_step: 'bogus' }).success).toBe(false);
  });

  it('accepts all valid design status values', () => {
    const statuses = ['intake', 'assets', 'copy', 'stage', 'complete', 'discarded'] as const;
    for (const status of statuses) {
      expect(updateDesignSchema.safeParse({ status }).success).toBe(true);
    }
  });
});

describe('createRunSchema', () => {
  it('accepts valid run', () => {
    expect(createRunSchema.safeParse({ name: 'Spring 2026 Drop' }).success).toBe(true);
  });

  it('accepts run with notes', () => {
    const result = createRunSchema.safeParse({ name: 'Test Run', notes: 'First batch' });
    expect(result.success).toBe(true);
  });

  it('rejects empty name', () => {
    expect(createRunSchema.safeParse({ name: '' }).success).toBe(false);
  });

  it('rejects missing name', () => {
    expect(createRunSchema.safeParse({}).success).toBe(false);
  });
});

describe('createPlatformCopySchema', () => {
  const validCopy = {
    design_id: VALID_UUID,
    platform:  'redbubble' as const,
  };

  it('accepts valid copy with defaults', () => {
    const result = createPlatformCopySchema.safeParse(validCopy);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.listing_title).toBe('');
      expect(result.data.has_unfilled_placeholders).toBe(false);
    }
  });

  it('accepts full copy', () => {
    const result = createPlatformCopySchema.safeParse({
      ...validCopy,
      listing_title:             'Funny Sarcasm T-Shirt',
      listing_description:       'A hilarious tee.',
      tags:                      ['funny', 'sarcasm'],
      has_unfilled_placeholders: true,
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid platform', () => {
    expect(createPlatformCopySchema.safeParse({ ...validCopy, platform: 'amazon' }).success).toBe(false);
    expect(createPlatformCopySchema.safeParse({ ...validCopy, platform: 'shopify' }).success).toBe(false);
    expect(createPlatformCopySchema.safeParse({ ...validCopy, platform: 'etsy' }).success).toBe(false);
  });

  it('accepts all valid platform values', () => {
    const platforms = ['printful', 'printify', 'redbubble', 'teepublic', 'society6', 'zazzle'] as const;
    for (const platform of platforms) {
      expect(createPlatformCopySchema.safeParse({ ...validCopy, platform }).success).toBe(true);
    }
  });

  it('rejects non-uuid design_id', () => {
    expect(createPlatformCopySchema.safeParse({ ...validCopy, design_id: 'not-a-uuid' }).success).toBe(false);
  });
});

describe('createPlatformExportSchema', () => {
  it('accepts valid export', () => {
    const result = createPlatformExportSchema.safeParse({
      design_id:    VALID_UUID,
      platform:     'redbubble',
      storage_path: 'design-assets/exports/redbubble/sarcasm-loading.zip',
      export_type:  'zip',
    });
    expect(result.success).toBe(true);
  });

  it('defaults export_type to zip', () => {
    const result = createPlatformExportSchema.safeParse({
      design_id:    VALID_UUID,
      platform:     'printful',
      storage_path: 'design-assets/exports/printful/sarcasm-loading.zip',
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.export_type).toBe('zip');
  });

  it('accepts png export type', () => {
    expect(createPlatformExportSchema.safeParse({
      design_id: VALID_UUID, platform: 'redbubble', storage_path: '/test.png', export_type: 'png',
    }).success).toBe(true);
  });

  it('rejects missing storage_path', () => {
    expect(createPlatformExportSchema.safeParse({
      design_id: VALID_UUID, platform: 'redbubble', storage_path: '',
    }).success).toBe(false);
  });
});

describe('createCopyTemplateSchema', () => {
  it('accepts minimal valid template', () => {
    const result = createCopyTemplateSchema.safeParse({ name: 'Standard Tee' });
    expect(result.success).toBe(true);
  });

  it('accepts full template with platform', () => {
    const result = createCopyTemplateSchema.safeParse({
      name:                 'Camping Redbubble Template',
      niche:                'camping',
      platform:             'redbubble',
      title_template:       '{{title}} — Camping Gift',
      description_template: 'Perfect for the {{niche}} enthusiast.',
      tags_template:        '{{title}}, camping, outdoor gift',
    });
    expect(result.success).toBe(true);
  });

  it('accepts null platform (applies to all)', () => {
    const result = createCopyTemplateSchema.safeParse({ name: 'Generic', platform: null });
    expect(result.success).toBe(true);
  });

  it('rejects invalid platform', () => {
    expect(createCopyTemplateSchema.safeParse({ name: 'Test', platform: 'etsy' }).success).toBe(false);
  });

  it('rejects empty name', () => {
    expect(createCopyTemplateSchema.safeParse({ name: '' }).success).toBe(false);
  });
});
