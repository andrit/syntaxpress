import { describe, it, expect } from 'vitest';
import {
  applyTemplate,
  buildPlaceholders,
  extractPlaceholders,
  validateTemplate,
} from '@/lib/admin/services/template-engine';
import type { Design } from '@/lib/admin/repositories';

const mockDesign: Design = {
  id:                 '550e8400-e29b-41d4-a716-446655440000',
  run_id:             'aaa00000-e29b-41d4-a716-446655440000',
  title:              'Sarcasm Loading',
  niche:              'humor',
  description:        'A loading bar for sarcasm',
  tags:               ['sarcasm', 'funny', 'tech'],
  status:             'intake',
  wizard_step:        'intake',
  source_file:        null,
  asset_status:       'none',
  quality_flags:      {},
  processed_assets:   {},
  shopify_product_id: null,
  created_by:         'user-123',
  created_at:         '2026-01-01T00:00:00Z',
  updated_at:         '2026-01-01T00:00:00Z',
};

describe('buildPlaceholders', () => {
  it('builds all placeholders from a design', () => {
    const p = buildPlaceholders(mockDesign);

    expect(p.title).toBe('Sarcasm Loading');
    expect(p.niche).toBe('humor');
    expect(p.description).toBe('A loading bar for sarcasm');
    expect(p.tags).toBe('sarcasm, funny, tech');
  });

  it('handles empty optional fields gracefully', () => {
    const sparse: Design = { ...mockDesign, niche: '', description: '', tags: [] };

    const p = buildPlaceholders(sparse);
    expect(p.niche).toBe('');
    expect(p.description).toBe('');
    expect(p.tags).toBe('');
  });
});

describe('applyTemplate', () => {
  it('replaces all known placeholders', () => {
    const template = '{{title}} Shirt | {{niche}} Humor';
    const placeholders = buildPlaceholders(mockDesign);

    const result = applyTemplate(template, placeholders);

    expect(result).toBe('Sarcasm Loading Shirt | humor Humor');
  });

  it('leaves unknown placeholders untouched', () => {
    const template = '{{title}} — {{unknown_field}}';
    const placeholders = buildPlaceholders(mockDesign);

    const result = applyTemplate(template, placeholders);

    expect(result).toBe('Sarcasm Loading — {{unknown_field}}');
  });

  it('handles template with no placeholders', () => {
    const result = applyTemplate('Just plain text', {});
    expect(result).toBe('Just plain text');
  });

  it('handles multiple occurrences of same placeholder', () => {
    const template = '{{niche}} loves {{niche}} things';
    const result = applyTemplate(template, { niche: 'humor' });
    expect(result).toBe('humor loves humor things');
  });
});

describe('extractPlaceholders', () => {
  it('extracts all unique placeholder names', () => {
    const template = '{{title}} for {{niche}} — {{title}} again and {{description}}';
    const result = extractPlaceholders(template);

    expect(result).toContain('title');
    expect(result).toContain('niche');
    expect(result).toContain('description');
    expect(result).toHaveLength(3); // unique
  });

  it('returns empty array for no placeholders', () => {
    expect(extractPlaceholders('no placeholders here')).toEqual([]);
  });
});

describe('validateTemplate', () => {
  it('returns empty array for valid templates', () => {
    const template = '{{title}} | {{niche}} | {{description}}';
    expect(validateTemplate(template)).toEqual([]);
  });

  it('returns unknown placeholder names', () => {
    const template = '{{title}} | {{custom_field}} | {{another}}';
    const unknowns = validateTemplate(template);

    expect(unknowns).toContain('custom_field');
    expect(unknowns).toContain('another');
    expect(unknowns).not.toContain('title');
  });
});
