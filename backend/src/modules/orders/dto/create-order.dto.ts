import { IsEnum, IsInt, IsOptional, IsString, MinLength } from 'class-validator';
import { PaymentMethod } from '../../../common/enums';

export class CreateOrderDto {
  @IsOptional()
  @IsInt()
  addressId?: number;

  @IsOptional()
  @IsString()
  couponCode?: string;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  shipReceiverName?: string;

  @IsOptional()
  @IsString()
  shipPhone?: string;

  @IsOptional()
  @IsString()
  shipProvince?: string;

  @IsOptional()
  @IsString()
  shipDistrict?: string;

  @IsOptional()
  @IsString()
  shipWard?: string;

  @IsOptional()
  @IsString()
  shipStreet?: string;
}
