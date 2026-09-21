import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from '../../entities/favorite.entity';
import { Product } from '../../entities/product.entity';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite) private readonly favoriteRepo: Repository<Favorite>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>
  ) {}

  async getMyFavorites(userId: number) {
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

  async toggle(userId: number, productId: number) {
    const product = await this.productRepo.findOne({ where: { productId } });
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    const existing = await this.favoriteRepo.findOne({ where: { userId, productId } });
    if (existing) {
      await this.favoriteRepo.remove(existing);
      return { isFavorite: false, message: 'Đã xóa khỏi danh sách yêu thích' };
    }

    await this.favoriteRepo.save({ userId, productId });
    return { isFavorite: true, message: 'Đã thêm vào danh sách yêu thích' };
  }

  async remove(userId: number, productId: number) {
    const favorite = await this.favoriteRepo.findOne({ where: { userId, productId } });
    if (!favorite) {
      throw new NotFoundException('Không tìm thấy mục yêu thích');
    }

    await this.favoriteRepo.remove(favorite);
    return { message: 'Đã xóa khỏi danh sách yêu thích' };
  }
}
