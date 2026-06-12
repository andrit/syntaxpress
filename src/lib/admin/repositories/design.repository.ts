import { Tables, InsertDto, UpdateDto, DesignStatus, WizardStep, AssetStatus } from '@/types/database';
import {
  BaseRepository,
  PaginationParams,
  PaginatedResult,
  unwrap,
} from './base';

export type Design = Tables<'designs'>;
export type { DesignStatus, WizardStep, AssetStatus };

export interface DesignFilters {
  runId?:  string;
  status?: DesignStatus;
  niche?:  string;
  search?: string;
}

export class DesignRepository extends BaseRepository {
  private readonly table = 'designs' as const;

  async findById(id: string): Promise<Design | null> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('id', id)
      .single();

    if (result.error?.code === 'PGRST116') return null;
    return unwrap(result, 'DesignRepository.findById');
  }

  async findByRunId(runId: string): Promise<Design[]> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('run_id', runId)
      .order('created_at', { ascending: true });

    return unwrap(result, 'DesignRepository.findByRunId');
  }

  async findMany(
    filters?: DesignFilters,
    pagination?: PaginationParams
  ): Promise<PaginatedResult<Design>> {
    const page     = pagination?.page     ?? 1;
    const pageSize = pagination?.pageSize ?? 20;
    const from     = (page - 1) * pageSize;
    const to       = from + pageSize - 1;

    let query = this.db.from(this.table).select('*', { count: 'exact' });

    if (filters?.runId)  query = query.eq('run_id', filters.runId);
    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.niche)  query = query.eq('niche', filters.niche);
    if (filters?.search) query = query.ilike('title', `%${filters.search}%`);

    const result = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    const data  = unwrap(result, 'DesignRepository.findMany');
    const total = result.count ?? 0;

    return { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async create(data: InsertDto<'designs'>): Promise<Design> {
    const result = await this.db.from(this.table).insert(data).select().single();
    return unwrap(result, 'DesignRepository.create');
  }

  async update(id: string, data: UpdateDto<'designs'>): Promise<Design> {
    const result = await this.db
      .from(this.table)
      .update(data)
      .eq('id', id)
      .select()
      .single();
    return unwrap(result, 'DesignRepository.update');
  }

  async delete(id: string): Promise<void> {
    const result = await this.db.from(this.table).delete().eq('id', id);
    if (result.error) unwrap(result, 'DesignRepository.delete');
  }

  async updateStatus(id: string, status: DesignStatus): Promise<Design> {
    return this.update(id, { status });
  }

  async updateWizardStep(id: string, step: WizardStep): Promise<Design> {
    return this.update(id, { wizard_step: step });
  }

  async updateAssetStatus(id: string, assetStatus: AssetStatus): Promise<Design> {
    return this.update(id, { asset_status: assetStatus });
  }

  async countByStatus(): Promise<Record<DesignStatus, number>> {
    const statuses: DesignStatus[] = ['intake', 'assets', 'copy', 'stage', 'complete', 'discarded'];
    const counts: Record<string, number> = {};

    for (const status of statuses) {
      const result = await this.db
        .from(this.table)
        .select('*', { count: 'exact', head: true })
        .eq('status', status);
      counts[status] = result.count ?? 0;
    }

    return counts as Record<DesignStatus, number>;
  }
}
