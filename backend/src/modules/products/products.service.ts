import {
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Like } from 'typeorm';
import { Product } from '../../entities/product.entity';
import { ProductVariant } from '../../entities/product-variant.entity';
import { ProductImage } from '../../entities/product-image.entity';
import { ProductTopping } from '../../entities/product-topping.entity';
import { Topping } from '../../entities/topping.entity';
import { Category } from '../../entities/category.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { RecordStatus } from '../../common/enums';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectRepository(ProductVariant) private readonly variantRepo: Repository<ProductVariant>,
    @InjectRepository(ProductImage) private readonly imageRepo: Repository<ProductImage>,
    @InjectRepository(ProductTopping) private readonly productToppingRepo: Repository<ProductTopping>,
    @InjectRepository(Topping) private readonly toppingRepo: Repository<Topping>,
    @InjectRepository(Category) private readonly categoryRepo: Repository<Category>
  ) {}

  async findAll(categoryId?: number, search?: string, sort?: string, page = 1) {
    const pageSize = 9;
    const where: Record<string, unknown> = {
      status: RecordStatus.ACTIVE,
      ...(categoryId ? { categoryId } : {})
    };

    if (search && search.trim()) {
      where.name = Like(`%${search.trim()}%`);
    }

    const order = { createdAt: 'DESC' as const };
    const products = await this.productRepo.find({
      where,
      relations: ['category'],
      order
    });

    const result = [];
    for (const product of products) {
      result.push(await this.enrichProductSummary(product));
    }

    if (sort === 'price_asc') {
      result.sort((a, b) => a.minPrice - b.minPrice);
    }

    const total = result.length;
    const start = (Math.max(page, 1) - 1) * pageSize;
    const items = result.slice(start, start + pageSize);

    return {
      items,
      total,
      page: Math.max(page, 1),
      pageSize
    };
  }

  async findBySlug(slug: string) {
    const product = await this.productRepo.findOne({
      where: { slug, status: RecordStatus.ACTIVE },
      relations: ['category']
    });
    if (!product) {
      throw new NotFoundException('Khong tim thay san pham');
    }
    return this.enrichProductDetail(product);
  }

  async findOneAdmin(id: number) {
    const product = await this.productRepo.findOne({
      where: { productId: id },
      relations: ['category']
    });
    if (!product) {
      throw new NotFoundException('Khong tim thay san pham');
    }
    return this.enrichProductDetail(product);
  }

  async create(dto: CreateProductDto) {
    await this.ensureCategoryExists(dto.categoryId);
    await this.ensureSlugUnique(dto.slug);

    const product = await this.productRepo.save({
      categoryId: dto.categoryId,
      name: dto.name,
      slug: dto.slug,
      description: dto.description ?? null,
      thumbnail: dto.thumbnail ?? null,
      status: dto.status ?? RecordStatus.ACTIVE
    });

    if (dto.variants?.length) {
      for (const variant of dto.variants) {
        await this.variantRepo.save({
          productId: product.productId,
          size: variant.size,
          price: String(variant.price),
          costPrice: String(variant.costPrice ?? 0),
          sku: variant.sku,
          status: variant.status ?? RecordStatus.ACTIVE
        });
      }
    }

    return this.enrichProductDetail(product);
  }

  async update(id: number, dto: UpdateProductDto) {
    const product = await this.productRepo.findOne({ where: { productId: id } });
    if (!product) {
      throw new NotFoundException('Khong tim thay san pham');
    }

    if (dto.categoryId) {
      await this.ensureCategoryExists(dto.categoryId);
    }
    if (dto.slug && dto.slug !== product.slug) {
      await this.ensureSlugUnique(dto.slug);
    }

    Object.assign(product, {
      ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.thumbnail !== undefined ? { thumbnail: dto.thumbnail } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {})
    });

    await this.productRepo.save(product);
    return this.enrichProductDetail(product);
  }

  async remove(id: number) {
    const product = await this.productRepo.findOne({ where: { productId: id } });
    if (!product) {
      throw new NotFoundException('Khong tim thay san pham');
    }
    product.status = RecordStatus.INACTIVE;
    await this.productRepo.save(product);
    return { message: 'Da vo hieu hoa san pham' };
  }

  private async enrichProductSummary(product: Product) {
    await this.ensureStandardVariants(product.productId);

    const variants = await this.variantRepo.find({
      where: { productId: product.productId, status: RecordStatus.ACTIVE },
      order: { price: 'ASC' }
    });

    const minPrice = variants.length
      ? Math.min(...variants.map((v) => Number(v.price)))
      : 0;

    return {
      productId: product.productId,
      categoryId: product.categoryId,
      categoryName: product.category?.categoryName ?? null,
      name: product.name,
      slug: product.slug,
      description: product.description,
      thumbnail: product.thumbnail,
      status: product.status,
      minPrice,
      variantCount: variants.length
    };
  }

  private async enrichProductDetail(product: Product) {
    await this.ensureStandardVariants(product.productId);

    const [variants, images, productToppings] = await Promise.all([
      this.variantRepo.find({
        where: { productId: product.productId, status: RecordStatus.ACTIVE },
        order: { price: 'ASC' }
      }),
      this.imageRepo.find({
        where: { productId: product.productId },
        order: { sortOrder: 'ASC' }
      }),
      this.productToppingRepo.find({ where: { productId: product.productId } })
    ]);

    const toppingIds = productToppings.map((pt) => pt.toppingId);
    const toppings =
      toppingIds.length > 0
        ? await this.toppingRepo.findBy({ toppingId: In(toppingIds) })
        : [];

    return {
      productId: product.productId,
      categoryId: product.categoryId,
      categoryName: product.category?.categoryName ?? null,
      name: product.name,
      slug: product.slug,
      description: product.description,
      thumbnail: product.thumbnail,
      status: product.status,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      variants: variants.map((v) => ({
        variantId: v.variantId,
        size: v.size,
        price: Number(v.price),
        costPrice: Number(v.costPrice),
        sku: v.sku,
        status: v.status
      })),
      images: images.map((img) => ({
        imageId: img.imageId,
        imageUrl: img.imageUrl,
        sortOrder: img.sortOrder
      })),
      toppings: toppings
        .filter((t) => t.status === RecordStatus.ACTIVE)
        .map((t) => ({
          toppingId: t.toppingId,
          name: t.name,
          price: Number(t.price),
          image: t.image
        }))
    };
  }

  private async ensureStandardVariants(productId: number) {
    const existingVariants = await this.variantRepo.find({
      where: { productId, status: RecordStatus.ACTIVE },
      order: { price: 'ASC' }
    });

    if (existingVariants.length === 0) {
      return;
    }

    const sizeOrder = ['S', 'M', 'L'];
    const baseVariant = existingVariants[0];
    const baseSize = (baseVariant.size || '').toUpperCase();
    const baseIndex = sizeOrder.indexOf(baseSize);
    const basePrice = Number(baseVariant.price || 0);

    for (const size of sizeOrder) {
      const alreadyExists = existingVariants.some((v) => (v.size || '').toUpperCase() === size);
      if (alreadyExists) {
        continue;
      }

      const targetIndex = sizeOrder.indexOf(size);
      const priceDelta = (targetIndex - (baseIndex >= 0 ? baseIndex : 1)) * 5000;
      const price = Math.max(1000, basePrice + priceDelta);

      await this.variantRepo.save({
        productId,
        size,
        price: String(price),
        costPrice: String(Math.max(1000, Math.round(price * 0.7))),
        sku: `${baseVariant.sku || `product-${productId}`}-${size}`,
        status: RecordStatus.ACTIVE
      });
    }
  }

  private async ensureCategoryExists(categoryId: number) {
    const category = await this.categoryRepo.findOne({ where: { categoryId } });
    if (!category) {
      throw new NotFoundException('Khong tim thay danh muc');
    }
  }

  private async ensureSlugUnique(slug: string) {
    const existing = await this.productRepo.findOne({ where: { slug } });
    if (existing) {
      throw new ConflictException('Slug da ton tai');
    }
  }
}
