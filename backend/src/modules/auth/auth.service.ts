import {
  ConflictException,
  Injectable,
  UnauthorizedException
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../entities/user.entity';
import { Role } from '../../entities/role.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AuthProvider, RecordStatus } from '../../common/enums';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.userRepo.findOne({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('Email da duoc su dung');
    }

    const customerRole = await this.roleRepo.findOne({ where: { roleName: 'customer' } });
    if (!customerRole) {
      throw new ConflictException('Vai tro customer chua duoc cau hinh');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.userRepo.save({
      roleId: customerRole.roleId,
      fullName: dto.fullName,
      email: dto.email,
      phone: dto.phone ?? null,
      passwordHash,
      provider: AuthProvider.LOCAL,
      status: RecordStatus.ACTIVE
    });

    return this.buildAuthResponse(user.userId);
  }

  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({
      where: { email: dto.email },
      relations: ['role']
    });

    if (!user || user.status !== RecordStatus.ACTIVE) {
      throw new UnauthorizedException('Email hoac mat khau khong dung');
    }

    if (!user.passwordHash) {
      throw new UnauthorizedException(
        'Tai khoan nay su dung dang nhap bang mang xa hoi. Vui long dang nhap bang Google hoac Facebook.'
      );
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Email hoac mat khau khong dung');
    }

    return this.buildAuthResponse(user.userId);
  }

  // ─── Social Login: Google ───────────────────────────────────────────
  async loginWithGoogle(idToken: string) {
    // Xác minh ID Token với Google API
    const googleUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`;
    const response = await fetch(googleUrl);

    if (!response.ok) {
      throw new UnauthorizedException('Google token khong hop le');
    }

    const payload = await response.json() as { sub: string; email: string; name: string; picture: string; aud: string };

    // Kiểm tra audience (client ID) có khớp không
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    if (clientId && payload.aud !== clientId) {
      throw new UnauthorizedException('Google token khong hop le (audience mismatch)');
    }

    const { sub: googleId, email, name, picture } = payload;

    if (!email) {
      throw new UnauthorizedException('Khong lay duoc email tu Google');
    }

    return this.findOrCreateSocialUser({
      provider: AuthProvider.GOOGLE,
      providerId: googleId,
      email,
      fullName: name || email.split('@')[0],
      avatar: picture || null
    });
  }

  // ─── Social Login: Facebook ─────────────────────────────────────────
  async loginWithFacebook(accessToken: string) {
    // Xác minh Access Token với Facebook Graph API
    const fbUrl = `https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${accessToken}`;
    const response = await fetch(fbUrl);

    if (!response.ok) {
      throw new UnauthorizedException('Facebook token khong hop le');
    }

    const payload = await response.json() as { id: string; email: string; name: string; picture: { data: { url: string } } };
    const { id: facebookId, email, name, picture } = payload;

    if (!email) {
      throw new UnauthorizedException(
        'Khong lay duoc email tu Facebook. Vui long cap quyen email cho ung dung.'
      );
    }

    const avatarUrl = picture?.data?.url || null;

    return this.findOrCreateSocialUser({
      provider: AuthProvider.FACEBOOK,
      providerId: facebookId,
      email,
      fullName: name || email.split('@')[0],
      avatar: avatarUrl
    });
  }

  // ─── Tìm hoặc tạo user từ Social Login ─────────────────────────────
  private async findOrCreateSocialUser(data: {
    provider: AuthProvider;
    providerId: string;
    email: string;
    fullName: string;
    avatar: string | null;
  }) {
    // Bước 1: Tìm theo email
    let user = await this.userRepo.findOne({
      where: { email: data.email },
      relations: ['role']
    });

    if (user) {
      // Email đã tồn tại → Cập nhật provider info nếu chưa có
      if (user.provider === AuthProvider.LOCAL) {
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
      throw new ConflictException('Vai tro customer chua duoc cau hinh');
    }

    const newUser = await this.userRepo.save({
      roleId: customerRole.roleId,
      fullName: data.fullName,
      email: data.email,
      passwordHash: null,
      provider: data.provider,
      providerId: data.providerId,
      avatar: data.avatar,
      status: RecordStatus.ACTIVE
    });

    return this.buildAuthResponse(newUser.userId);
  }

  async getProfile(userId: number) {
    const user = await this.userRepo.findOne({
      where: { userId },
      relations: ['role']
    });

    if (!user) {
      throw new UnauthorizedException('Khong tim thay nguoi dung');
    }

    return this.sanitizeUser(user);
  }

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const user = await this.userRepo.findOne({ where: { userId } });
    if (!user) {
      throw new UnauthorizedException('Khong tim thay nguoi dung');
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

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.userRepo.findOne({ where: { userId } });
    if (!user) {
      throw new UnauthorizedException('Khong tim thay nguoi dung');
    }

    // Nếu user đăng nhập bằng Social Login lần đầu set password → không cần currentPassword
    if (user.passwordHash) {
      const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
      if (!valid) {
        throw new UnauthorizedException('Mat khau hien tai khong dung');
      }
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.userRepo.save(user);

    return { message: 'Doi mat khau thanh cong' };
  }

  async forgotPassword(email: string) {
    const trimmed = email?.trim().toLowerCase();
    if (!trimmed) {
      throw new UnauthorizedException('Vui long nhap email hop le');
    }
    const user = await this.userRepo.findOne({ where: { email: trimmed } });
    if (user && user.status === RecordStatus.ACTIVE) {
      // Log reset instruction in server console (SMTP integration point)
      console.log(`[Auth] Password reset requested for ${user.email} (userId=${user.userId})`);
    }
    return {
      message: `Nếu email ${trimmed} tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.`
    };
  }

  private async buildAuthResponse(userId: number) {
    const user = await this.userRepo.findOne({
      where: { userId },
      relations: ['role']
    });

    if (!user) {
      throw new UnauthorizedException('Khong tim thay nguoi dung');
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

  private sanitizeUser(user: User) {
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
}


