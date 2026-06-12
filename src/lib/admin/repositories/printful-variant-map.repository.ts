import { Tables, InsertDto, UpdateDto } from '@/types/database';
import { BaseRepository, unwrap } from './base';

export type PrintfulVariantMap = Tables<'printful_variant_maps'>;

export class PrintfulVariantMapRepository extends BaseRepository {
  private readonly table = 'printful_variant_maps' as const;

  async findById(id: string): Promise<PrintfulVariantMap | null> {
    const result = await this.db.from(this.table).select('*').eq('id', id).single();
    if (result.error?.code === 'PGRST116') return null;
    return unwrap(result, 'PrintfulVariantMapRepository.findById');
  }

  async findByProductType(productType: string): Promise<PrintfulVariantMap[]> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('product_type', productType)
      .order('size')
      .order('color');

    return unwrap(result, 'PrintfulVariantMapRepository.findByProductType');
  }

  async findByVariant(
    productType: string,
    size: string,
    color: string
  ): Promise<PrintfulVariantMap | null> {
    const result = await this.db
      .from(this.table)
      .select('*')
      .eq('product_type', productType)
      .eq('size', size)
      .eq('color', color)
      .single();

    if (result.error?.code === 'PGRST116') return null;
    return unwrap(result, 'PrintfulVariantMapRepository.findByVariant');
  }

  async create(data: InsertDto<'printful_variant_maps'>): Promise<PrintfulVariantMap> {
    const result = await this.db.from(this.table).insert(data).select().single();
    return unwrap(result, 'PrintfulVariantMapRepository.create');
  }

  async createMany(data: InsertDto<'printful_variant_maps'>[]): Promise<PrintfulVariantMap[]> {
    const result = await this.db.from(this.table).insert(data).select();
    return unwrap(result, 'PrintfulVariantMapRepository.createMany');
  }

  async update(id: string, data: UpdateDto<'printful_variant_maps'>): Promise<PrintfulVariantMap> {
    const result = await this.db
      .from(this.table)
      .update(data)
      .eq('id', id)
      .select()
      .single();

    return unwrap(result, 'PrintfulVariantMapRepository.update');
  }

  async setShopifyVariantId(id: string, shopifyVariantId: string): Promise<PrintfulVariantMap> {
    return this.update(id, { shopify_variant_id: shopifyVariantId });
  }
}
