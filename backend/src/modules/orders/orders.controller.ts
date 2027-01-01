import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateGuestOrderDto } from './dto/create-guest-order.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/interfaces/jwt-payload.interface';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('guest')
  createGuest(@Body() dto: CreateGuestOrderDto) {
    return this.ordersService.createGuestOrder(dto);
  }

  @Get('guest/lookup')
  @UseGuards(JwtAuthGuard)
  lookupGuest(
    @CurrentUser() user: AuthUser,
    @Query('orderCode') orderCode: string,
    @Query('phone') phone: string
  ) {
    return this.ordersService.findGuestOrder(user.userId, user.role, orderCode, phone);
  }

  @Post('validate-coupon')
  @UseGuards(JwtAuthGuard)
  validateCoupon(
    @CurrentUser() user: AuthUser,
    @Body('code') code: string,
    @Body('subtotal') subtotal: number
  ) {
    return this.ordersService.previewCoupon(user.userId, code, Number(subtotal || 0));
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(user.userId, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  findAll(@CurrentUser() user: AuthUser) {
    return this.ordersService.findAll(user.userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.ordersService.findOne(user.userId, id);
  }

  @Post(':id/cancel')
  @UseGuards(JwtAuthGuard)
  cancel(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.ordersService.cancelOrder(user.userId, id);
  }
}
