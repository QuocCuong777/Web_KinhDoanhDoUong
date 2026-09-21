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
exports.FavoritesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const favorite_entity_1 = require("../../entities/favorite.entity");
const product_entity_1 = require("../../entities/product.entity");
let FavoritesService = class FavoritesService {
    constructor(favoriteRepo, productRepo) {
        this.favoriteRepo = favoriteRepo;
        this.productRepo = productRepo;
    }
    async getMyFavorites(userId) {
        const favorites = await this.favoriteRepo.find({
            where: { userId },
            order: { favoriteId: 'DESC' },
            relations: ['product']
        });
        return favorites.map((favorite) => ({
            favoriteId: favorite.favoriteId,
            productId: favorite.product.productId,
            name: favorite.product.name,
            slug: favorite.product.slug,
            thumbnail: favorite.product.thumbnail,
            description: favorite.product.description
        }));
    }
    async toggle(userId, productId) {
        const product = await this.productRepo.findOne({ where: { productId } });
        if (!product) {
            throw new common_1.NotFoundException('Không tìm thấy sản phẩm');
        }
        const existing = await this.favoriteRepo.findOne({ where: { userId, productId } });
        if (existing) {
            await this.favoriteRepo.remove(existing);
            return { isFavorite: false, message: 'Đã xóa khỏi danh sách yêu thích' };
        }
        await this.favoriteRepo.save({ userId, productId });
        return { isFavorite: true, message: 'Đã thêm vào danh sách yêu thích' };
    }
    async remove(userId, productId) {
        const favorite = await this.favoriteRepo.findOne({ where: { userId, productId } });
        if (!favorite) {
            throw new common_1.NotFoundException('Không tìm thấy mục yêu thích');
        }
        await this.favoriteRepo.remove(favorite);
        return { message: 'Đã xóa khỏi danh sách yêu thích' };
    }
};
exports.FavoritesService = FavoritesService;
exports.FavoritesService = FavoritesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(favorite_entity_1.Favorite)),
    __param(1, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], FavoritesService);
