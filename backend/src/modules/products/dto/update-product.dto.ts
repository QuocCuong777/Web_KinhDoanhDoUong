import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { RecordStatus } from '../../../common/enums';

export class UpdateProductDto {
  @IsOptional()
  @IsInt()
  categoryId?: number;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  thumbnail?: string;

  @IsOptional()
  @IsEnum(RecordStatus)
  status?: RecordStatus;
}
