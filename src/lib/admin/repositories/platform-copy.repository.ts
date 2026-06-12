import { Tables, InsertDto, UpdateDto, Platform } from '@/types/database';
import { BaseRepository, unwrap } from './base';

export type PlatformCopy = Tables<'platform_copies'>;
export type { Platform };

export class PlatformCopyRepository extends BaseRepository {
  private readonly table = 'platform_copies' as const;

  async findById(id: string): Promise<PlatformCopy | null> {
    const result = await this.db.from(this.table).select('*').eq('id', id).single();
    if (result.error?.code === 'PGRST116') return null;
    return unwrap(result, 'PlatformCopyRepository.findById');
  }

  async findByDesignId(designId: string): Promise<PlatformCopy[]> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('design_id', designId)
      .order('platform');

    return unwrap(result, 'PlatformCopyRepository.findByDesignId');
  }

  async findByDesignAndPlatform(
    designId: string,
    platform: Platform
  ): Promise<PlatformCopy | null> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('design_id', designId)
      .eq('platform', platform)
      .single();

    if (result.error?.code === 'PGRST116') return null;
    return unwrap(result, 'PlatformCopyRepository.findByDesignAndPlatform');
  }

  async upsert(data: InsertDto<'platform_copies'>): Promise<PlatformCopy> {
    const result = await this.db
      .from(this.table)
      .upsert(data, { onConflict: 'design_id,platform' })
      .select()
      .single();

    return unwrap(result, 'PlatformCopyRepository.upsert');
  }

  async create(data: InsertDto<'platform_copies'>): Promise<PlatformCopy> {
    const result = await this.db.from(this.table).insert(data).select().single();
    return unwrap(result, 'PlatformCopyRepository.create');
  }

  async update(id: string, data: UpdateDto<'platform_copies'>): Promise<PlatformCopy> {
    const result = await this.db
      .from(this.table)
      .update(data)
      .eq('id', id)
      .select()
      .single();

    return unwrap(result, 'PlatformCopyRepository.update');
  }

  async delete(id: string): Promise<void> {
    const result = await this.db.from(this.table).delete().eq('id', id);
    if (result.error) unwrap(result, 'PlatformCopyRepository.delete');
  }

  async deleteByDesignId(designId: string): Promise<void> {
    const result = await this.db
      .from(this.table)
      .delete()
      .eq('design_id', designId);

    if (result.error) unwrap(result, 'PlatformCopyRepository.deleteByDesignId');
  }
}
