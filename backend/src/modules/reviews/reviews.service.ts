import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from '../../entities/review.entity';
import { Order } from '../../entities/order.entity';
import { Product } from '../../entities/product.entity';
import { OrderStatus } from '../../common/enums';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review) private readonly reviewRepo: Repository<Review>,
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>
  ) {}

  async getProductReviews(productId: number) {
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

  async getMyReviews(userId: number) {
    return this.reviewRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      relations: ['product']
    });
  }

  async create(userId: number, body: { productId: number; rating: number; comment?: string }) {
    if (!body.rating || body.rating < 1 || body.rating > 5) {
      throw new BadRequestException('Rating phải từ 1 đến 5');
    }

    const product = await this.productRepo.findOne({ where: { productId: body.productId } });
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    const completedOrder = await this.orderRepo.findOne({
      where: { userId, orderStatus: OrderStatus.COMPLETED },
      order: { createdAt: 'DESC' }
    });

    if (!completedOrder) {
      throw new BadRequestException('Bạn cần có ít nhất một đơn hàng đã hoàn thành trước khi đánh giá');
    }

    const existing = await this.reviewRepo.findOne({
      where: { productId: body.productId, userId, orderId: completedOrder.orderId }
    });
    if (existing) {
      throw new BadRequestException('Bạn đã đánh giá sản phẩm này cho đơn hàng này');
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

  async update(userId: number, reviewId: number, body: { rating?: number; comment?: string }) {
    const review = await this.reviewRepo.findOne({ where: { reviewId, userId } });
    if (!review) {
      throw new NotFoundException('Không tìm thấy đánh giá');
    }

    if (body.rating !== undefined) {
      if (body.rating < 1 || body.rating > 5) {
        throw new BadRequestException('Rating phải từ 1 đến 5');
      }
      review.rating = body.rating;
    }

    if (body.comment !== undefined) {
      review.comment = body.comment;
    }

    return this.reviewRepo.save(review);
  }

  async remove(userId: number, reviewId: number) {
    const review = await this.reviewRepo.findOne({ where: { reviewId, userId } });
    if (!review) {
      throw new NotFoundException('Không tìm thấy đánh giá');
    }

    await this.reviewRepo.remove(review);
    return { message: 'Đã xóa đánh giá' };
  }
}
