import { Tables, InsertDto } from '@/types/database';
import { BaseRepository, unwrap } from './base';

export type RunDesign = Tables<'run_designs'>;

export class RunDesignRepository extends BaseRepository {
  private readonly table = 'run_designs' as const;

  async findByRunId(runId: string): Promise<RunDesign[]> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('run_id', runId)
      .order('added_at', { ascending: true });

    return unwrap(result, 'RunDesignRepository.findByRunId');
  }

  async findByDesignId(designId: string): Promise<RunDesign[]> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('design_id', designId);

    return unwrap(result, 'RunDesignRepository.findByDesignId');
  }

  async existsByRunAndDesign(runId: string, designId: string): Promise<boolean> {
    const result = await this.db
      .from(this.table)
      .select('run_id', { count: 'exact', head: true })
      .eq('run_id', runId)
      .eq('design_id', designId);

    return (result.count ?? 0) > 0;
  }

  async create(data: InsertDto<'run_designs'>): Promise<RunDesign> {
    const result = await this.db
      .from(this.table)
      .insert(data)
      .select()
      .single();

    return unwrap(result, 'RunDesignRepository.create');
  }

  async createMany(data: InsertDto<'run_designs'>[]): Promise<RunDesign[]> {
    const result = await this.db.from(this.table).insert(data).select();
    return unwrap(result, 'RunDesignRepository.createMany');
  }

  async delete(runId: string, designId: string): Promise<void> {
    const result = await this.db
      .from(this.table)
      .delete()
      .eq('run_id', runId)
      .eq('design_id', designId);

    if (result.error) unwrap(result, 'RunDesignRepository.delete');
  }

  async countByRun(runId: string): Promise<number> {
    const result = await this.db
      .from(this.table)
      .select('*', { count: 'exact', head: true })
      .eq('run_id', runId);

    return result.count ?? 0;
  }
}
