import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DesignService, DesignServiceError } from '@/lib/admin/services/design.service';
import type { DesignRepository } from '@/lib/admin/repositories/design.repository';
import type { PlatformCopyRepository } from '@/lib/admin/repositories/platform-copy.repository';
import type { PlatformExportRepository } from '@/lib/admin/repositories/platform-export.repository';

function createMockDesignRepo(): jest.Mocked<DesignRepository> {
  return {
    findById:          vi.fn(),
    findByRunId:       vi.fn(),
    findMany:          vi.fn(),
    create:            vi.fn(),
    update:            vi.fn(),
    delete:            vi.fn(),
    updateStatus:      vi.fn(),
    updateWizardStep:  vi.fn(),
    updateAssetStatus: vi.fn(),
    countByStatus:     vi.fn(),
  } as any;
}

function createMockCopyRepo(): jest.Mocked<PlatformCopyRepository> {
  return { findByDesignId: vi.fn(), create: vi.fn() } as any;
}

function createMockExportRepo(): jest.Mocked<PlatformExportRepository> {
  return { findByDesignId: vi.fn(), create: vi.fn() } as any;
}

const mockDesign = {
  id:                 '550e8400-e29b-41d4-a716-446655440000',
  run_id:             'aaa00000-e29b-41d4-a716-446655440000',
  title:              'Sarcasm Loading',
  niche:              'humor',
  description:        'A loading bar for sarcasm',
  tags:               ['sarcasm', 'funny'],
  status:             'intake' as const,
  wizard_step:        'intake' as const,
  source_file:        null,
  asset_status:       'none' as const,
  quality_flags:      {},
  processed_assets:   {},
  shopify_product_id: null,
  created_by:         'user-123',
  created_at:         '2026-01-01T00:00:00Z',
  updated_at:         '2026-01-01T00:00:00Z',
};

describe('DesignService', () => {
  let service: DesignService;
  let designRepo: ReturnType<typeof createMockDesignRepo>;
  let copyRepo:   ReturnType<typeof createMockCopyRepo>;
  let exportRepo: ReturnType<typeof createMockExportRepo>;

  beforeEach(() => {
    designRepo = createMockDesignRepo();
    copyRepo   = createMockCopyRepo();
    exportRepo = createMockExportRepo();
    service    = new DesignService(designRepo, copyRepo, exportRepo);
  });

  // ── getById ──

  describe('getById', () => {
    it('returns design when found', async () => {
      designRepo.findById.mockResolvedValue(mockDesign);
      const result = await service.getById(mockDesign.id);
      expect(result).toEqual(mockDesign);
      expect(designRepo.findById).toHaveBeenCalledWith(mockDesign.id);
    });

    it('throws NOT_FOUND when design does not exist', async () => {
      designRepo.findById.mockResolvedValue(null);
      await expect(service.getById('nonexistent')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });
  });

  // ── create ──

  describe('create', () => {
    const validInput = {
      run_id: 'aaa00000-e29b-41d4-a716-446655440000',
      title:  'New Design',
      tags:   ['test'],
    };

    it('creates design with valid input', async () => {
      designRepo.create.mockResolvedValue({ ...mockDesign, ...validInput });

      const result = await service.create(validInput, 'user-123');

      expect(designRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          run_id:     validInput.run_id,
          title:      'New Design',
          created_by: 'user-123',
        })
      );
      expect(result.title).toBe('New Design');
    });

    it('throws VALIDATION for empty title', async () => {
      await expect(
        service.create({ ...validInput, title: '' }, 'user-123')
      ).rejects.toMatchObject({ code: 'VALIDATION' });
      expect(designRepo.create).not.toHaveBeenCalled();
    });

    it('throws VALIDATION for missing run_id', async () => {
      await expect(
        service.create({ title: 'Test' } as any, 'user-123')
      ).rejects.toMatchObject({ code: 'VALIDATION' });
    });

    it('throws VALIDATION for invalid run_id (not uuid)', async () => {
      await expect(
        service.create({ ...validInput, run_id: 'not-a-uuid' }, 'user-123')
      ).rejects.toMatchObject({ code: 'VALIDATION' });
    });
  });

  // ── update ──

  describe('update', () => {
    it('updates design with valid partial input', async () => {
      designRepo.findById.mockResolvedValue(mockDesign);
      designRepo.update.mockResolvedValue({ ...mockDesign, title: 'Updated' });

      const result = await service.update(mockDesign.id, { title: 'Updated' });

      expect(result.title).toBe('Updated');
      expect(designRepo.update).toHaveBeenCalledWith(
        mockDesign.id,
        expect.objectContaining({ title: 'Updated' })
      );
    });

    it('throws NOT_FOUND for nonexistent design', async () => {
      designRepo.findById.mockResolvedValue(null);
      await expect(service.update('nonexistent', { title: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });

    it('rejects old status values', async () => {
      await expect(
        service.update(mockDesign.id, { status: 'draft' as any })
      ).rejects.toMatchObject({ code: 'VALIDATION' });
    });

    it('accepts new status values', async () => {
      designRepo.findById.mockResolvedValue(mockDesign);
      designRepo.update.mockResolvedValue({ ...mockDesign, status: 'complete' });

      await expect(
        service.update(mockDesign.id, { status: 'complete' })
      ).resolves.toBeDefined();
    });
  });

  // ── updateStatus ──

  describe('updateStatus', () => {
    it('updates design status', async () => {
      designRepo.findById.mockResolvedValue(mockDesign);
      designRepo.updateStatus.mockResolvedValue({ ...mockDesign, status: 'assets' });

      const result = await service.updateStatus(mockDesign.id, 'assets');
      expect(result.status).toBe('assets');
    });
  });

  // ── advanceWizardStep ──

  describe('advanceWizardStep', () => {
    it('advances wizard step', async () => {
      designRepo.findById.mockResolvedValue(mockDesign);
      designRepo.updateWizardStep.mockResolvedValue({ ...mockDesign, wizard_step: 'assets' });

      const result = await service.advanceWizardStep(mockDesign.id, 'assets');
      expect(result.wizard_step).toBe('assets');
    });
  });

  // ── getStatusCounts ──

  describe('getStatusCounts', () => {
    it('returns counts for all new status values', async () => {
      const counts = { intake: 3, assets: 2, copy: 1, stage: 0, complete: 5, discarded: 1 };
      designRepo.countByStatus.mockResolvedValue(counts);

      const result = await service.getStatusCounts();
      expect(result).toEqual(counts);
      expect(result).not.toHaveProperty('draft');
      expect(result).not.toHaveProperty('staged');
    });
  });

  // ── getFullDesign ──

  describe('getFullDesign', () => {
    it('returns design with copies and exports', async () => {
      designRepo.findById.mockResolvedValue(mockDesign);
      copyRepo.findByDesignId.mockResolvedValue([
        { id: 'c1', platform: 'redbubble', listing_title: 'Sarcasm Loading Shirt' },
      ]);
      exportRepo.findByDesignId.mockResolvedValue([
        { id: 'e1', platform: 'redbubble', storage_path: '/exports/rb.zip', export_type: 'zip' },
      ]);

      const result = await service.getFullDesign(mockDesign.id);

      expect(result.title).toBe(mockDesign.title);
      expect(result.copies).toHaveLength(1);
      expect(result.exports).toHaveLength(1);
    });
  });
});
