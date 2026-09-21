import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateAddressDto {
  @IsString()
  @MinLength(2)
  receiverName!: string;

  @IsString()
  @MinLength(8)
  phone!: string;

  @IsString()
  province!: string;

  @IsString()
  district!: string;

  @IsString()
  ward!: string;

  @IsString()
  street!: string;

  @IsOptional()
  isDefault?: boolean;
}
