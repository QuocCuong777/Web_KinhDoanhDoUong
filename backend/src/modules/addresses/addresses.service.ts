import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Address } from '../../entities/address.entity';
import { CreateAddressDto } from './dto/create-address.dto';

@Injectable()
export class AddressesService {
  constructor(
    @InjectRepository(Address) private readonly addressRepo: Repository<Address>
  ) {}

  findByUser(userId: number) {
    return this.addressRepo.find({
      where: { userId },
      order: { isDefault: 'DESC', createdAt: 'DESC' }
    });
  }

  async create(userId: number, dto: CreateAddressDto) {
    if (dto.isDefault) {
      await this.addressRepo.update({ userId }, { isDefault: false });
    }

    return this.addressRepo.save({
      userId,
      receiverName: dto.receiverName,
      phone: dto.phone,
      province: dto.province,
      district: dto.district,
      ward: dto.ward,
      street: dto.street,
      isDefault: dto.isDefault ?? false
    });
  }

  async setDefault(userId: number, addressId: number) {
    await this.addressRepo.update({ userId }, { isDefault: false });
    const address = await this.findOneForUser(userId, addressId);
    address.isDefault = true;
    return this.addressRepo.save(address);
  }

  async update(userId: number, addressId: number, dto: CreateAddressDto) {
    const address = await this.findOneForUser(userId, addressId);

    if (dto.isDefault) {
      await this.addressRepo.update({ userId }, { isDefault: false });
    }

    Object.assign(address, {
      receiverName: dto.receiverName,
      phone: dto.phone,
      province: dto.province,
      district: dto.district,
      ward: dto.ward,
      street: dto.street,
      isDefault: dto.isDefault ?? address.isDefault
    });

    return this.addressRepo.save(address);
  }

  async remove(userId: number, addressId: number) {
    const address = await this.findOneForUser(userId, addressId);
    await this.addressRepo.remove(address);
    return { message: 'Da xoa dia chi' };
  }

  async findOneForUser(userId: number, addressId: number) {
    const address = await this.addressRepo.findOne({ where: { addressId, userId } });
    if (!address) {
      throw new NotFoundException('Khong tim thay dia chi');
    }
    return address;
  }
}
