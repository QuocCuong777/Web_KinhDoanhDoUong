import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/user.entity';
import { AuthUser, JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { RecordStatus } from '../../common/enums';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @InjectRepository(User) private readonly userRepo: Repository<User>
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'dacn-coffeeshop-secret')
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.userRepo.findOne({
      where: { userId: payload.sub },
      relations: ['role']
    });

    if (!user || user.status !== RecordStatus.ACTIVE) {
      throw new UnauthorizedException('Tai khoan khong hop le');
    }

    return {
      userId: user.userId,
      email: user.email,
      role: user.role.roleName
    };
  }
}
