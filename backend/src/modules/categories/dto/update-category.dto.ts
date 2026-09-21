import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { RecordStatus } from '../../../common/enums';

export class UpdateCategoryDto {
  @IsOptional()
  @IsInt()
  parentId?: number | null;

  @IsOptional()
  @IsString()
  categoryName?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(RecordStatus)
  status?: RecordStatus;
}
