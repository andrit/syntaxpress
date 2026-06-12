import {
  RunRepository,
  Run,
  RunStatus,
  RunDesignRepository,
  RunDesign,
  DesignRepository,
  PaginationParams,
  PaginatedResult,
} from '../repositories';
import { createRunSchema, CreateRunInput, updateRunSchema, UpdateRunInput } from '../validators/schemas';

export class RunServiceError extends Error {
  constructor(
    message: string,
    public readonly code: 'VALIDATION' | 'NOT_FOUND' | 'CONFLICT' | 'INVALID_STATE' | 'INTERNAL' = 'INTERNAL'
  ) {
    super(message);
    this.name = 'RunServiceError';
  }
}

export type RunProgress = {
  total:      number;
  complete:   number;
  discarded:  number;
  active:     number;
  percentage: number;
};

export type RunWithProgress = Run & { progress: RunProgress };

export class RunService {
  constructor(
    private readonly runs: RunRepository,
    private readonly runDesigns: RunDesignRepository,
    private readonly designs: DesignRepository
  ) {}

  async getById(id: string): Promise<Run> {
    const run = await this.runs.findById(id);
    if (!run) throw new RunServiceError(`Run not found: ${id}`, 'NOT_FOUND');
    return run;
  }

  async getWithProgress(id: string): Promise<RunWithProgress> {
    const run     = await this.getById(id);
    const progress = await this.computeProgress(id);
    return { ...run, progress };
  }

  async list(
    status?: RunStatus,
    pagination?: PaginationParams
  ): Promise<PaginatedResult<Run>> {
    return this.runs.findMany(status, pagination);
  }

  async create(input: CreateRunInput, createdBy: string): Promise<Run> {
    const parsed = createRunSchema.safeParse(input);
    if (!parsed.success) {
      const message = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new RunServiceError(message, 'VALIDATION');
    }

    return this.runs.create({ ...parsed.data, created_by: createdBy });
  }

  async update(id: string, input: UpdateRunInput): Promise<Run> {
    const parsed = updateRunSchema.safeParse(input);
    if (!parsed.success) {
      const message = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new RunServiceError(message, 'VALIDATION');
    }

    await this.getById(id);
    return this.runs.update(id, parsed.data);
  }

  async delete(id: string): Promise<void> {
    const run = await this.getById(id);
    if (run.status === 'in_progress') {
      throw new RunServiceError('Cannot delete an in-progress run', 'INVALID_STATE');
    }
    await this.runs.delete(id);
  }

  /**
   * Complete a run. Enforces invariant: all designs must be complete or discarded.
   */
  async complete(id: string): Promise<Run> {
    const run = await this.getById(id);
    if (run.status === 'complete') {
      throw new RunServiceError('Run is already complete', 'INVALID_STATE');
    }

    const runDesigns = await this.runDesigns.findByRunId(id);
    const designRows = await Promise.all(
      runDesigns.map((rd) => this.designs.findById(rd.design_id))
    );

    const blocking = designRows.filter(
      (d) => d && d.status !== 'complete' && d.status !== 'discarded'
    );

    if (blocking.length > 0) {
      const titles = blocking.map((d) => d!.title).join(', ');
      throw new RunServiceError(
        `Cannot complete run — ${blocking.length} design(s) still in progress: ${titles}`,
        'INVALID_STATE'
      );
    }

    return this.runs.update(id, { status: 'complete' });
  }

  // ── Design membership ──

  async addDesign(runId: string, designId: string): Promise<RunDesign> {
    await this.getById(runId);

    const exists = await this.runDesigns.existsByRunAndDesign(runId, designId);
    if (exists) {
      throw new RunServiceError('Design is already in this run', 'CONFLICT');
    }

    return this.runDesigns.create({ run_id: runId, design_id: designId });
  }

  async removeDesign(runId: string, designId: string): Promise<void> {
    await this.getById(runId);
    await this.runDesigns.delete(runId, designId);
  }

  async getDesigns(runId: string): Promise<RunDesign[]> {
    return this.runDesigns.findByRunId(runId);
  }

  // ── Progress ──

  private async computeProgress(runId: string): Promise<RunProgress> {
    const runDesigns = await this.runDesigns.findByRunId(runId);
    const total      = runDesigns.length;

    if (total === 0) {
      return { total: 0, complete: 0, discarded: 0, active: 0, percentage: 0 };
    }

    const designRows = await Promise.all(
      runDesigns.map((rd) => this.designs.findById(rd.design_id))
    );

    let complete  = 0;
    let discarded = 0;

    for (const d of designRows) {
      if (!d) continue;
      if (d.status === 'complete')  complete++;
      if (d.status === 'discarded') discarded++;
    }

    const active     = total - complete - discarded;
    const percentage = Math.round(((complete + discarded) / total) * 100);

    return { total, complete, discarded, active, percentage };
  }
}
