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
exports.ReviewsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const review_entity_1 = require("../../entities/review.entity");
const order_entity_1 = require("../../entities/order.entity");
const product_entity_1 = require("../../entities/product.entity");
const enums_1 = require("../../common/enums");
let ReviewsService = class ReviewsService {
    constructor(reviewRepo, orderRepo, productRepo) {
        this.reviewRepo = reviewRepo;
        this.orderRepo = orderRepo;
        this.productRepo = productRepo;
    }
    async getProductReviews(productId) {
        const reviews = await this.reviewRepo.find({
            where: { productId },
            order: { createdAt: 'DESC' },
            relations: ['user']
        });
        const averageRating = reviews.length
            ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
            : 0;
        return {
            productId,
            averageRating: Number(averageRating.toFixed(1)),
            totalReviews: reviews.length,
            items: reviews.map((review) => ({
                reviewId: review.reviewId,
                rating: review.rating,
                comment: review.comment,
                reply: review.reply,
                createdAt: review.createdAt,
                user: {
                    userId: review.user.userId,
                    fullName: review.user.fullName,
                    avatar: review.user.avatar
                }
            }))
        };
    }
    async getMyReviews(userId) {
        return this.reviewRepo.find({
            where: { userId },
            order: { createdAt: 'DESC' },
            relations: ['product']
        });
    }
    async create(userId, body) {
        if (!body.rating || body.rating < 1 || body.rating > 5) {
            throw new common_1.BadRequestException('Rating phải từ 1 đến 5');
        }
        const product = await this.productRepo.findOne({ where: { productId: body.productId } });
        if (!product) {
            throw new common_1.NotFoundException('Không tìm thấy sản phẩm');
        }
        const completedOrder = await this.orderRepo.findOne({
            where: { userId, orderStatus: enums_1.OrderStatus.COMPLETED },
            order: { createdAt: 'DESC' }
        });
        if (!completedOrder) {
            throw new common_1.BadRequestException('Bạn cần có ít nhất một đơn hàng đã hoàn thành trước khi đánh giá');
        }
        const existing = await this.reviewRepo.findOne({
            where: { productId: body.productId, userId, orderId: completedOrder.orderId }
        });
        if (existing) {
            throw new common_1.BadRequestException('Bạn đã đánh giá sản phẩm này cho đơn hàng này');
        }
        const review = await this.reviewRepo.save({
            productId: body.productId,
            userId,
            orderId: completedOrder.orderId,
            rating: body.rating,
            comment: body.comment ?? null
        });
        return review;
    }
    async update(userId, reviewId, body) {
        const review = await this.reviewRepo.findOne({ where: { reviewId, userId } });
        if (!review) {
            throw new common_1.NotFoundException('Không tìm thấy đánh giá');
        }
        if (body.rating !== undefined) {
            if (body.rating < 1 || body.rating > 5) {
                throw new common_1.BadRequestException('Rating phải từ 1 đến 5');
            }
            review.rating = body.rating;
        }
        if (body.comment !== undefined) {
            review.comment = body.comment;
        }
        return this.reviewRepo.save(review);
    }
    async remove(userId, reviewId) {
        const review = await this.reviewRepo.findOne({ where: { reviewId, userId } });
        if (!review) {
            throw new common_1.NotFoundException('Không tìm thấy đánh giá');
        }
        await this.reviewRepo.remove(review);
        return { message: 'Đã xóa đánh giá' };
    }
};
exports.ReviewsService = ReviewsService;
exports.ReviewsService = ReviewsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(review_entity_1.Review)),
    __param(1, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __param(2, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], ReviewsService);
