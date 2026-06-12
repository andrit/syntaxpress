import {
  DesignRepository,
  Design,
  DesignFilters,
  DesignStatus,
  WizardStep,
  PlatformCopyRepository,
  PlatformCopy,
  PlatformExportRepository,
  PlatformExport,
  PaginationParams,
  PaginatedResult,
} from '../repositories';
import {
  CreateDesignInput,
  UpdateDesignInput,
  createDesignSchema,
  updateDesignSchema,
} from '../validators/schemas';

export class DesignServiceError extends Error {
  constructor(
    message: string,
    public readonly code: 'VALIDATION' | 'NOT_FOUND' | 'CONFLICT' | 'INVALID_STATE' | 'INTERNAL' = 'INTERNAL'
  ) {
    super(message);
    this.name = 'DesignServiceError';
  }
}

export class DesignService {
  constructor(
    private readonly designs: DesignRepository,
    private readonly copies: PlatformCopyRepository,
    private readonly exports: PlatformExportRepository
  ) {}

  async getById(id: string): Promise<Design> {
    const design = await this.designs.findById(id);
    if (!design) throw new DesignServiceError(`Design not found: ${id}`, 'NOT_FOUND');
    return design;
  }

  async list(
    filters?: DesignFilters,
    pagination?: PaginationParams
  ): Promise<PaginatedResult<Design>> {
    return this.designs.findMany(filters, pagination);
  }

  async create(input: CreateDesignInput, createdBy: string): Promise<Design> {
    const parsed = createDesignSchema.safeParse(input);
    if (!parsed.success) {
      const message = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new DesignServiceError(message, 'VALIDATION');
    }

    return this.designs.create({ ...parsed.data, created_by: createdBy });
  }

  async update(id: string, input: UpdateDesignInput): Promise<Design> {
    const parsed = updateDesignSchema.safeParse(input);
    if (!parsed.success) {
      const message = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new DesignServiceError(message, 'VALIDATION');
    }

    await this.getById(id);
    return this.designs.update(id, parsed.data);
  }

  async delete(id: string): Promise<void> {
    await this.getById(id);
    await this.designs.delete(id);
  }

  async updateStatus(id: string, status: DesignStatus): Promise<Design> {
    await this.getById(id);
    return this.designs.updateStatus(id, status);
  }

  async advanceWizardStep(id: string, step: WizardStep): Promise<Design> {
    await this.getById(id);
    return this.designs.updateWizardStep(id, step);
  }

  async getStatusCounts(): Promise<Record<DesignStatus, number>> {
    return this.designs.countByStatus();
  }

  async getFullDesign(id: string): Promise<Design & { copies: PlatformCopy[]; exports: PlatformExport[] }> {
    const design = await this.getById(id);
    const [copies, exports] = await Promise.all([
      this.copies.findByDesignId(id),
      this.exports.findByDesignId(id),
    ]);

    return { ...design, copies, exports };
  }
}
