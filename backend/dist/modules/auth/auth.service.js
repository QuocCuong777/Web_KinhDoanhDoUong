"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bcrypt = __importStar(require("bcrypt"));
const user_entity_1 = require("../../entities/user.entity");
const role_entity_1 = require("../../entities/role.entity");
const enums_1 = require("../../common/enums");
let AuthService = class AuthService {
    constructor(userRepo, roleRepo, jwtService, configService) {
        this.userRepo = userRepo;
        this.roleRepo = roleRepo;
        this.jwtService = jwtService;
        this.configService = configService;
    }
    async register(dto) {
        const existing = await this.userRepo.findOne({ where: { email: dto.email } });
        if (existing) {
            throw new common_1.ConflictException('Email da duoc su dung');
        }
        const customerRole = await this.roleRepo.findOne({ where: { roleName: 'customer' } });
        if (!customerRole) {
            throw new common_1.ConflictException('Vai tro customer chua duoc cau hinh');
        }
        const passwordHash = await bcrypt.hash(dto.password, 10);
        const user = await this.userRepo.save({
            roleId: customerRole.roleId,
            fullName: dto.fullName,
            email: dto.email,
            phone: dto.phone ?? null,
            passwordHash,
            provider: enums_1.AuthProvider.LOCAL,
            status: enums_1.RecordStatus.ACTIVE
        });
        return this.buildAuthResponse(user.userId);
    }
    async login(dto) {
        const user = await this.userRepo.findOne({
            where: { email: dto.email },
            relations: ['role']
        });
        if (!user || user.status !== enums_1.RecordStatus.ACTIVE) {
            throw new common_1.UnauthorizedException('Email hoac mat khau khong dung');
        }
        if (!user.passwordHash) {
            throw new common_1.UnauthorizedException('Tai khoan nay su dung dang nhap bang mang xa hoi. Vui long dang nhap bang Google hoac Facebook.');
        }
        const valid = await bcrypt.compare(dto.password, user.passwordHash);
        if (!valid) {
            throw new common_1.UnauthorizedException('Email hoac mat khau khong dung');
        }
        return this.buildAuthResponse(user.userId);
    }
    // ─── Social Login: Google ───────────────────────────────────────────
    async loginWithGoogle(idToken) {
        // Xác minh ID Token với Google API
        const googleUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`;
        const response = await fetch(googleUrl);
        if (!response.ok) {
            throw new common_1.UnauthorizedException('Google token khong hop le');
        }
        const payload = await response.json();
        // Kiểm tra audience (client ID) có khớp không
        const clientId = this.configService.get('GOOGLE_CLIENT_ID');
        if (clientId && payload.aud !== clientId) {
            throw new common_1.UnauthorizedException('Google token khong hop le (audience mismatch)');
        }
        const { sub: googleId, email, name, picture } = payload;
        if (!email) {
            throw new common_1.UnauthorizedException('Khong lay duoc email tu Google');
        }
        return this.findOrCreateSocialUser({
            provider: enums_1.AuthProvider.GOOGLE,
            providerId: googleId,
            email,
            fullName: name || email.split('@')[0],
            avatar: picture || null
        });
    }
    // ─── Social Login: Facebook ─────────────────────────────────────────
    async loginWithFacebook(accessToken) {
        // Xác minh Access Token với Facebook Graph API
        const fbUrl = `https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${accessToken}`;
        const response = await fetch(fbUrl);
        if (!response.ok) {
            throw new common_1.UnauthorizedException('Facebook token khong hop le');
        }
        const payload = await response.json();
        const { id: facebookId, email, name, picture } = payload;
        if (!email) {
            throw new common_1.UnauthorizedException('Khong lay duoc email tu Facebook. Vui long cap quyen email cho ung dung.');
        }
        const avatarUrl = picture?.data?.url || null;
        return this.findOrCreateSocialUser({
            provider: enums_1.AuthProvider.FACEBOOK,
            providerId: facebookId,
            email,
            fullName: name || email.split('@')[0],
            avatar: avatarUrl
        });
    }
    // ─── Tìm hoặc tạo user từ Social Login ─────────────────────────────
    async findOrCreateSocialUser(data) {
        // Bước 1: Tìm theo email
        let user = await this.userRepo.findOne({
            where: { email: data.email },
            relations: ['role']
        });
        if (user) {
            // Email đã tồn tại → Cập nhật provider info nếu chưa có
            if (user.provider === enums_1.AuthProvider.LOCAL) {
                user.provider = data.provider;
                user.providerId = data.providerId;
                if (!user.avatar && data.avatar) {
                    user.avatar = data.avatar;
                }
                await this.userRepo.save(user);
            }
            return this.buildAuthResponse(user.userId);
        }
        // Bước 2: Tạo tài khoản mới
        const customerRole = await this.roleRepo.findOne({ where: { roleName: 'customer' } });
        if (!customerRole) {
            throw new common_1.ConflictException('Vai tro customer chua duoc cau hinh');
        }
        const newUser = await this.userRepo.save({
            roleId: customerRole.roleId,
            fullName: data.fullName,
            email: data.email,
            passwordHash: null,
            provider: data.provider,
            providerId: data.providerId,
            avatar: data.avatar,
            status: enums_1.RecordStatus.ACTIVE
        });
        return this.buildAuthResponse(newUser.userId);
    }
    async getProfile(userId) {
        const user = await this.userRepo.findOne({
            where: { userId },
            relations: ['role']
        });
        if (!user) {
            throw new common_1.UnauthorizedException('Khong tim thay nguoi dung');
        }
        return this.sanitizeUser(user);
    }
    async updateProfile(userId, dto) {
        const user = await this.userRepo.findOne({ where: { userId } });
        if (!user) {
            throw new common_1.UnauthorizedException('Khong tim thay nguoi dung');
        }
        Object.assign(user, {
            ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
            ...(dto.phone !== undefined ? { phone: dto.phone || null } : {}),
            ...(dto.gender !== undefined ? { gender: dto.gender || null } : {}),
            ...(dto.birthday !== undefined ? { birthday: dto.birthday || null } : {})
        });
        await this.userRepo.save(user);
        return this.sanitizeUser(user);
    }
    async changePassword(userId, dto) {
        const user = await this.userRepo.findOne({ where: { userId } });
        if (!user) {
            throw new common_1.UnauthorizedException('Khong tim thay nguoi dung');
        }
        // Nếu user đăng nhập bằng Social Login lần đầu set password → không cần currentPassword
        if (user.passwordHash) {
            const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
            if (!valid) {
                throw new common_1.UnauthorizedException('Mat khau hien tai khong dung');
            }
        }
        user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
        await this.userRepo.save(user);
        return { message: 'Doi mat khau thanh cong' };
    }
    async buildAuthResponse(userId) {
        const user = await this.userRepo.findOne({
            where: { userId },
            relations: ['role']
        });
        if (!user) {
            throw new common_1.UnauthorizedException('Khong tim thay nguoi dung');
        }
        const payload = {
            sub: user.userId,
            email: user.email,
            role: user.role.roleName
        };
        return {
            accessToken: this.jwtService.sign(payload),
            user: this.sanitizeUser(user)
        };
    }
    sanitizeUser(user) {
        return {
            userId: user.userId,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            avatar: user.avatar,
            gender: user.gender,
            birthday: user.birthday,
            totalPoint: user.totalPoint,
            status: user.status,
            role: user.role.roleName,
            provider: user.provider,
            createdAt: user.createdAt
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(role_entity_1.Role)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
