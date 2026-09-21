"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const product_entity_1 = require("../../entities/product.entity");
const product_variant_entity_1 = require("../../entities/product-variant.entity");
const product_image_entity_1 = require("../../entities/product-image.entity");
const product_topping_entity_1 = require("../../entities/product-topping.entity");
const topping_entity_1 = require("../../entities/topping.entity");
const category_entity_1 = require("../../entities/category.entity");
const enums_1 = require("../../common/enums");
let ProductsService = class ProductsService {
    constructor(productRepo, variantRepo, imageRepo, productToppingRepo, toppingRepo, categoryRepo) {
        this.productRepo = productRepo;
        this.variantRepo = variantRepo;
        this.imageRepo = imageRepo;
        this.productToppingRepo = productToppingRepo;
        this.toppingRepo = toppingRepo;
        this.categoryRepo = categoryRepo;
    }
    async findAll(categoryId, search, sort, page = 1) {
        const pageSize = 9;
        const where = {
            status: enums_1.RecordStatus.ACTIVE,
            ...(categoryId ? { categoryId } : {})
        };
        if (search && search.trim()) {
            where.name = (0, typeorm_2.Like)(`%${search.trim()}%`);
        }
        const order = { createdAt: 'DESC' };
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
    async findBySlug(slug) {
        const product = await this.productRepo.findOne({
            where: { slug, status: enums_1.RecordStatus.ACTIVE },
            relations: ['category']
        });
        if (!product) {
            throw new common_1.NotFoundException('Khong tim thay san pham');
        }
        return this.enrichProductDetail(product);
    }
    async findOneAdmin(id) {
        const product = await this.productRepo.findOne({
            where: { productId: id },
            relations: ['category']
        });
        if (!product) {
            throw new common_1.NotFoundException('Khong tim thay san pham');
        }
        return this.enrichProductDetail(product);
    }
    async create(dto) {
        await this.ensureCategoryExists(dto.categoryId);
        await this.ensureSlugUnique(dto.slug);
        const product = await this.productRepo.save({
            categoryId: dto.categoryId,
            name: dto.name,
            slug: dto.slug,
            description: dto.description ?? null,
            thumbnail: dto.thumbnail ?? null,
            status: dto.status ?? enums_1.RecordStatus.ACTIVE
        });
        if (dto.variants?.length) {
            for (const variant of dto.variants) {
                await this.variantRepo.save({
                    productId: product.productId,
                    size: variant.size,
                    price: String(variant.price),
                    costPrice: String(variant.costPrice ?? 0),
                    sku: variant.sku,
                    status: variant.status ?? enums_1.RecordStatus.ACTIVE
                });
            }
        }
        return this.enrichProductDetail(product);
    }
    async update(id, dto) {
        const product = await this.productRepo.findOne({ where: { productId: id } });
        if (!product) {
            throw new common_1.NotFoundException('Khong tim thay san pham');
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
    async remove(id) {
        const product = await this.productRepo.findOne({ where: { productId: id } });
        if (!product) {
            throw new common_1.NotFoundException('Khong tim thay san pham');
        }
        product.status = enums_1.RecordStatus.INACTIVE;
        await this.productRepo.save(product);
        return { message: 'Da vo hieu hoa san pham' };
    }
    async enrichProductSummary(product) {
        await this.ensureStandardVariants(product.productId);
        const variants = await this.variantRepo.find({
            where: { productId: product.productId, status: enums_1.RecordStatus.ACTIVE },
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
    async enrichProductDetail(product) {
        await this.ensureStandardVariants(product.productId);
        const [variants, images, productToppings] = await Promise.all([
            this.variantRepo.find({
                where: { productId: product.productId, status: enums_1.RecordStatus.ACTIVE },
                order: { price: 'ASC' }
            }),
            this.imageRepo.find({
                where: { productId: product.productId },
                order: { sortOrder: 'ASC' }
            }),
            this.productToppingRepo.find({ where: { productId: product.productId } })
        ]);
        const toppingIds = productToppings.map((pt) => pt.toppingId);
        const toppings = toppingIds.length > 0
            ? await this.toppingRepo.findBy({ toppingId: (0, typeorm_2.In)(toppingIds) })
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
                .filter((t) => t.status === enums_1.RecordStatus.ACTIVE)
                .map((t) => ({
                toppingId: t.toppingId,
                name: t.name,
                price: Number(t.price),
                image: t.image
            }))
        };
    }
    async ensureStandardVariants(productId) {
        const existingVariants = await this.variantRepo.find({
            where: { productId, status: enums_1.RecordStatus.ACTIVE },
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
                status: enums_1.RecordStatus.ACTIVE
            });
        }
    }
    async ensureCategoryExists(categoryId) {
        const category = await this.categoryRepo.findOne({ where: { categoryId } });
        if (!category) {
            throw new common_1.NotFoundException('Khong tim thay danh muc');
        }
    }
    async ensureSlugUnique(slug) {
        const existing = await this.productRepo.findOne({ where: { slug } });
        if (existing) {
            throw new common_1.ConflictException('Slug da ton tai');
        }
    }
};
exports.ProductsService = ProductsService;
exports.ProductsService = ProductsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(1, (0, typeorm_1.InjectRepository)(product_variant_entity_1.ProductVariant)),
    __param(2, (0, typeorm_1.InjectRepository)(product_image_entity_1.ProductImage)),
    __param(3, (0, typeorm_1.InjectRepository)(product_topping_entity_1.ProductTopping)),
    __param(4, (0, typeorm_1.InjectRepository)(topping_entity_1.Topping)),
    __param(5, (0, typeorm_1.InjectRepository)(category_entity_1.Category)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], ProductsService);
