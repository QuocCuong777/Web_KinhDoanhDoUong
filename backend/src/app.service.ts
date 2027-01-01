import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Banner } from './entities/banner.entity';
import { RecordStatus } from './common/enums';

@Injectable()
export class AppService {
  constructor(
    @InjectRepository(Banner) private readonly bannerRepo: Repository<Banner>
  ) {}

  getHello(): { message: string } {
    return { message: 'Backend NestJS đang chạy' };
  }

  async getActiveBanners() {
    const banners = await this.bannerRepo.find({
      where: { status: RecordStatus.ACTIVE },
      order: { sortOrder: 'ASC', bannerId: 'DESC' }
    });
    return banners.map((b) => ({
      bannerId: b.bannerId,
      image: b.image,
      title: b.title,
      link: b.link,
      sortOrder: b.sortOrder
    }));
  }
}
