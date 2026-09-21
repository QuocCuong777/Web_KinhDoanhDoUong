import { IsEnum, IsOptional, IsString } from 'class-validator';
import { Gender } from '../../../common/enums';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsString()
  birthday?: string;
}
