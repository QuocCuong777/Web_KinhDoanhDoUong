import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/interfaces/jwt-payload.interface';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'staff')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // UPLOAD FILE
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req: any, _file: any, cb: any) => {
          const uploadPath = join(__dirname, '../../..', 'uploads');
          if (!existsSync(uploadPath)) {
            mkdirSync(uploadPath, { recursive: true });
          }
          cb(null, uploadPath);
        },
        filename: (_req: any, file: any, cb: any) => {
          const randomName = Array(16)
            .fill(null)
            .map(() => Math.floor(Math.random() * 16).toString(16))
            .join('');
          cb(null, `${Date.now()}-${randomName}${extname(file.originalname)}`);
        }
      })
    })
  )
  uploadFile(@UploadedFile() file?: any) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file hình ảnh hợp lệ');
    }
    return {
      url: `/uploads/${file.filename}`,
      fullUrl: `http://localhost:3001/uploads/${file.filename}`,
      filename: file.filename
    };
  }

  // DASHBOARD & STATS
  @Get('stats')
  getStats() {
    return this.adminService.getStats();
  }

  // ORDERS
  @Get('orders')
  getOrders(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('customerType') customerType?: string
  ) {
    return this.adminService.getOrders(status, search, customerType);
  }

  @Get('orders/:id')
  getOrderDetail(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.getOrderDetail(id);
  }

  @Patch('orders/:id/status')
  updateOrderStatus(
    @Param('id', ParseIntPipe) id: number,
    @Query('status') status?: string,
    @Body('status') bodyStatus?: string,
    @Body('note') note?: string
  ) {
    const targetStatus = status || bodyStatus || '';
    return this.adminService.updateOrderStatus(id, targetStatus, note);
  }

  @Patch('orders/:id/payment-status')
  updatePaymentStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('status') status: string
  ) {
    return this.adminService.updatePaymentStatus(id, status);
  }

  // PRODUCTS & VARIANTS
  @Get('products')
  getProducts() {
    return this.adminService.getProductsAdmin();
  }

  @Post('products')
  saveProduct(@Body() body: any) {
    return this.adminService.saveProduct(body);
  }

  @Patch('products/:id/toggle')
  toggleProductStatus(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.toggleProductStatus(id);
  }

  // TOPPINGS
  @Get('toppings')
  getToppings() {
    return this.adminService.getToppings();
  }

  @Post('toppings')
  saveTopping(@Body() body: any) {
    return this.adminService.saveTopping(body);
  }

  @Patch('toppings/:id/toggle')
  toggleToppingStatus(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.toggleToppingStatus(id);
  }

  // CATEGORIES
  @Get('categories')
  getCategories() {
    return this.adminService.getCategories();
  }

  @Post('categories')
  saveCategory(@Body() body: any) {
    return this.adminService.saveCategory(body);
  }

  @Patch('categories/:id/toggle')
  toggleCategoryStatus(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.toggleCategoryStatus(id);
  }

  // USERS
  @Get('users')
  getUsers(@Query('search') search?: string, @Query('roleId') roleId?: string) {
    return this.adminService.getUsers(search, roleId ? Number(roleId) : undefined);
  }

  @Patch('users/:id/role')
  updateUserRole(@Param('id', ParseIntPipe) id: number, @Body('roleId', ParseIntPipe) roleId: number) {
    return this.adminService.updateUserRole(id, roleId);
  }

  @Patch('users/:id/toggle')
  toggleUserStatus(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.toggleUserStatus(id);
  }

  // COUPONS
  @Get('coupons')
  getCoupons() {
    return this.adminService.getCoupons();
  }

  @Post('coupons')
  saveCoupon(@Body() body: any) {
    return this.adminService.saveCoupon(body);
  }

  @Patch('coupons/:id/toggle')
  toggleCouponStatus(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.toggleCouponStatus(id);
  }

  @Delete('coupons/:id')
  deleteCoupon(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteCoupon(id);
  }

  // INVENTORY
  @Get('inventory')
  getInventory() {
    return this.adminService.getInventory();
  }

  @Post('inventory/update')
  updateInventory(
    @Body('variantId', ParseIntPipe) variantId: number,
    @Body('quantity', ParseIntPipe) quantity: number,
    @Body('type') type?: string,
    @Body('note') note?: string
  ) {
    return this.adminService.updateInventory(variantId, quantity, type, note);
  }

  // BANNERS
  @Get('banners')
  getBanners() {
    return this.adminService.getBanners();
  }

  @Post('banners')
  saveBanner(@Body() body: any) {
    return this.adminService.saveBanner(body);
  }

  @Patch('banners/:id/toggle')
  toggleBannerStatus(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.toggleBannerStatus(id);
  }

  @Delete('banners/:id')
  deleteBanner(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteBanner(id);
  }

  // REVIEWS
  @Get('reviews')
  getReviews() {
    return this.adminService.getReviews();
  }

  @Post('reviews/:id/reply')
  replyReview(
    @Param('id', ParseIntPipe) id: number,
    @Body('reply') reply: string,
    @CurrentUser() user: AuthUser
  ) {
    return this.adminService.replyReview(id, reply, user?.userId);
  }

  @Delete('reviews/:id')
  deleteReview(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteReview(id);
  }

  // STORES
  @Get('stores')
  getStores() {
    return this.adminService.getStores();
  }

  @Post('stores')
  saveStore(@Body() body: any) {
    return this.adminService.saveStore(body);
  }

  @Patch('stores/:id/toggle')
  toggleStoreStatus(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.toggleStoreStatus(id);
  }
}
