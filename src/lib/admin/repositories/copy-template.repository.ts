import { Tables, InsertDto, UpdateDto, Platform } from '@/types/database';
import { BaseRepository, unwrap } from './base';

export type CopyTemplate = Tables<'copy_templates'>;

export class CopyTemplateRepository extends BaseRepository {
  private readonly table = 'copy_templates' as const;

  async findById(id: string): Promise<CopyTemplate | null> {
    const result = await this.db.from(this.table).select('*').eq('id', id).single();
    if (result.error?.code === 'PGRST116') return null;
    return unwrap(result, 'CopyTemplateRepository.findById');
  }

  async findAll(): Promise<CopyTemplate[]> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .order('name');

    return unwrap(result, 'CopyTemplateRepository.findAll');
  }

  async findByPlatform(platform: Platform): Promise<CopyTemplate[]> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .or(`platform.eq.${platform},platform.is.null`)
      .order('niche');

    return unwrap(result, 'CopyTemplateRepository.findByPlatform');
  }

  async findByNiche(niche: string): Promise<CopyTemplate[]> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('niche', niche)
      .order('platform');

    return unwrap(result, 'CopyTemplateRepository.findByNiche');
  }

  async create(data: InsertDto<'copy_templates'>): Promise<CopyTemplate> {
    const result = await this.db.from(this.table).insert(data).select().single();
    return unwrap(result, 'CopyTemplateRepository.create');
  }

  async update(id: string, data: UpdateDto<'copy_templates'>): Promise<CopyTemplate> {
    const result = await this.db
      .from(this.table)
      .update(data)
      .eq('id', id)
      .select()
      .single();

    return unwrap(result, 'CopyTemplateRepository.update');
  }

  async delete(id: string): Promise<void> {
    const result = await this.db.from(this.table).delete().eq('id', id);
    if (result.error) unwrap(result, 'CopyTemplateRepository.delete');
  }
}
