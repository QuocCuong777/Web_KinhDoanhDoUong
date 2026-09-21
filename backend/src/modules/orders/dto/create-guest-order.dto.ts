import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested
} from 'class-validator';
import { PaymentMethod } from '../../../common/enums';
import { AddCartItemDto } from '../../cart/dto/cart-item.dto';

export class CreateGuestOrderDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AddCartItemDto)
  items!: AddCartItemDto[];

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @IsString()
  note?: string;

  @IsString()
  @MinLength(2)
  shipReceiverName!: string;

  @IsString()
  @MinLength(8)
  shipPhone!: string;

  @IsString()
  shipProvince!: string;

  @IsString()
  shipDistrict!: string;

  @IsString()
  shipWard!: string;

  @IsString()
  shipStreet!: string;

  @IsOptional()
  @IsString()
  guestEmail?: string;
}
