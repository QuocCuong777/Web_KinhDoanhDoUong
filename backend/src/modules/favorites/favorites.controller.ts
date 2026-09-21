import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards
} from '@nestjs/common';
import { FavoritesService } from './favorites.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/interfaces/jwt-payload.interface';

@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  getMyFavorites(@CurrentUser() user: AuthUser) {
    return this.favoritesService.getMyFavorites(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('product/:productId')
  toggle(@CurrentUser() user: AuthUser, @Param('productId', ParseIntPipe) productId: number) {
    return this.favoritesService.toggle(user.userId, productId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('product/:productId')
  remove(@CurrentUser() user: AuthUser, @Param('productId', ParseIntPipe) productId: number) {
    return this.favoritesService.remove(user.userId, productId);
  }
}
