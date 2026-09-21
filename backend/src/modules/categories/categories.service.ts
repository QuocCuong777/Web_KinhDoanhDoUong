import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../../entities/category.entity';
import { RecordStatus } from '../../common/enums';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category) private readonly categoryRepo: Repository<Category>
  ) {}

  findAll() {
    return this.categoryRepo.find({
      where: { status: RecordStatus.ACTIVE },
      order: { categoryName: 'ASC' }
    });
  }

  async findOne(id: number) {
    const category = await this.categoryRepo.findOne({
      where: { categoryId: id, status: RecordStatus.ACTIVE }
    });
    if (!category) {
      throw new NotFoundException('Khong tim thay danh muc');
    }
    return category;
  }

  async create(dto: CreateCategoryDto) {
    if (dto.parentId) {
      await this.ensureCategoryExists(dto.parentId);
    }

    return this.categoryRepo.save({
      parentId: dto.parentId ?? null,
      categoryName: dto.categoryName,
      image: dto.image ?? null,
      description: dto.description ?? null,
      status: dto.status ?? RecordStatus.ACTIVE
    });
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const category = await this.categoryRepo.findOne({ where: { categoryId: id } });
    if (!category) {
      throw new NotFoundException('Không tìm thấy danh mục');
    }
    if (dto.parentId === id) {
      throw new NotFoundException('Danh mục không thể là danh mục cha của chính nó');
    }
    if (dto.parentId) {
      await this.ensureCategoryExists(dto.parentId);
    }

    Object.assign(category, dto);
    return this.categoryRepo.save(category);
  }

  async remove(id: number) {
    const category = await this.categoryRepo.findOne({ where: { categoryId: id } });
    if (!category) {
      throw new NotFoundException('Không tìm thấy danh mục');
    }

    category.status = RecordStatus.INACTIVE;
    return this.categoryRepo.save(category);
  }

  private async ensureCategoryExists(id: number) {
    const category = await this.categoryRepo.findOne({ where: { categoryId: id } });
    if (!category) {
      throw new NotFoundException('Không tìm thấy danh mục cha');
    }
  }
}
