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
exports.AddressesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const address_entity_1 = require("../../entities/address.entity");
let AddressesService = class AddressesService {
    constructor(addressRepo) {
        this.addressRepo = addressRepo;
    }
    findByUser(userId) {
        return this.addressRepo.find({
            where: { userId },
            order: { isDefault: 'DESC', createdAt: 'DESC' }
        });
    }
    async create(userId, dto) {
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
    async setDefault(userId, addressId) {
        await this.addressRepo.update({ userId }, { isDefault: false });
        const address = await this.findOneForUser(userId, addressId);
        address.isDefault = true;
        return this.addressRepo.save(address);
    }
    async update(userId, addressId, dto) {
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
    async remove(userId, addressId) {
        const address = await this.findOneForUser(userId, addressId);
        await this.addressRepo.remove(address);
        return { message: 'Da xoa dia chi' };
    }
    async findOneForUser(userId, addressId) {
        const address = await this.addressRepo.findOne({ where: { addressId, userId } });
        if (!address) {
            throw new common_1.NotFoundException('Khong tim thay dia chi');
        }
        return address;
    }
};
exports.AddressesService = AddressesService;
exports.AddressesService = AddressesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(address_entity_1.Address)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], AddressesService);
