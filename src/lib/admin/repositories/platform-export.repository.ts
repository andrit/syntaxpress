import { Tables, InsertDto, UpdateDto, Platform, ExportType } from '@/types/database';
import { BaseRepository, unwrap } from './base';

export type PlatformExport = Tables<'platform_exports'>;
export type { ExportType };

export class PlatformExportRepository extends BaseRepository {
  private readonly table = 'platform_exports' as const;

  async findByDesignId(designId: string): Promise<PlatformExport[]> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('design_id', designId)
      .order('platform');

    return unwrap(result, 'PlatformExportRepository.findByDesignId');
  }

  async findByDesignAndPlatform(
    designId: string,
    platform: Platform
  ): Promise<PlatformExport[]> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('design_id', designId)
      .eq('platform', platform);

    return unwrap(result, 'PlatformExportRepository.findByDesignAndPlatform');
  }

  async create(data: InsertDto<'platform_exports'>): Promise<PlatformExport> {
    const result = await this.db.from(this.table).insert(data).select().single();
    return unwrap(result, 'PlatformExportRepository.create');
  }

  async createMany(data: InsertDto<'platform_exports'>[]): Promise<PlatformExport[]> {
    const result = await this.db.from(this.table).insert(data).select();
    return unwrap(result, 'PlatformExportRepository.createMany');
  }

  async update(id: string, data: UpdateDto<'platform_exports'>): Promise<PlatformExport> {
    const result = await this.db
      .from(this.table)
      .update(data)
      .eq('id', id)
      .select()
      .single();

    return unwrap(result, 'PlatformExportRepository.update');
  }

  async incrementDownloadCount(id: string): Promise<void> {
    await this.db.rpc('increment_download_count', { export_id: id });
  }

  async delete(id: string): Promise<void> {
    const result = await this.db.from(this.table).delete().eq('id', id);
    if (result.error) unwrap(result, 'PlatformExportRepository.delete');
  }

  async deleteByDesignId(designId: string): Promise<void> {
    const result = await this.db
      .from(this.table)
      .delete()
      .eq('design_id', designId);

    if (result.error) unwrap(result, 'PlatformExportRepository.deleteByDesignId');
  }
}
