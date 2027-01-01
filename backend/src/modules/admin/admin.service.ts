import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, In, IsNull, Not } from 'typeorm';
import { Order } from '../../entities/order.entity';
import { Payment } from '../../entities/payment.entity';
import { OrderItem } from '../../entities/order-item.entity';
import { OrderItemTopping } from '../../entities/order-item-topping.entity';
import { Product } from '../../entities/product.entity';
import { ProductVariant } from '../../entities/product-variant.entity';
import { Topping } from '../../entities/topping.entity';
import { ProductTopping } from '../../entities/product-topping.entity';
import { Category } from '../../entities/category.entity';
import { User } from '../../entities/user.entity';
import { Role } from '../../entities/role.entity';
import { OrderStatusHistory } from '../../entities/order-status-history.entity';
import { Coupon } from '../../entities/coupon.entity';
import { Inventory } from '../../entities/inventory.entity';
import { InventoryTransaction } from '../../entities/inventory-transaction.entity';
import { Banner } from '../../entities/banner.entity';
import { Review } from '../../entities/review.entity';
import { Store } from '../../entities/store.entity';
import { OrderStatus, PaymentStatus, RecordStatus, DiscountType, InventoryTransactionType } from '../../common/enums';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(Payment) private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(OrderItem) private readonly orderItemRepo: Repository<OrderItem>,
    @InjectRepository(OrderItemTopping) private readonly orderItemToppingRepo: Repository<OrderItemTopping>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectRepository(ProductVariant) private readonly variantRepo: Repository<ProductVariant>,
    @InjectRepository(Topping) private readonly toppingRepo: Repository<Topping>,
    @InjectRepository(ProductTopping) private readonly productToppingRepo: Repository<ProductTopping>,
    @InjectRepository(Category) private readonly categoryRepo: Repository<Category>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(OrderStatusHistory) private readonly historyRepo: Repository<OrderStatusHistory>,
    @InjectRepository(Coupon) private readonly couponRepo: Repository<Coupon>,
    @InjectRepository(Inventory) private readonly inventoryRepo: Repository<Inventory>,
    @InjectRepository(InventoryTransaction) private readonly inventoryTxRepo: Repository<InventoryTransaction>,
    @InjectRepository(Banner) private readonly bannerRepo: Repository<Banner>,
    @InjectRepository(Review) private readonly reviewRepo: Repository<Review>,
    @InjectRepository(Store) private readonly storeRepo: Repository<Store>
  ) {}

  // 1. DASHBOARD & STATS
  async getStats() {
    const [
      totalOrders,
      totalProducts,
      totalUsers,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      guestOrders,
      memberOrders
    ] = await Promise.all([
      this.orderRepo.count(),
      this.productRepo.count({ where: { status: RecordStatus.ACTIVE } }),
      this.userRepo.count(),
      this.orderRepo.count({ where: { orderStatus: OrderStatus.PENDING } }),
      this.orderRepo.count({ where: { orderStatus: OrderStatus.COMPLETED } }),
      this.orderRepo.count({ where: { orderStatus: OrderStatus.CANCELLED } }),
      this.orderRepo.count({ where: { userId: IsNull() } }),
      this.orderRepo.count({ where: { userId: Not(IsNull()) } })
    ]);

    // Total Revenue (Completed orders)
    const revenueResult = await this.orderRepo
      .createQueryBuilder('order')
      .select('SUM(order.total)', 'totalRevenue')
      .where('order.orderStatus = :status', { status: OrderStatus.COMPLETED })
      .getRawOne();

    const totalRevenue = Number(revenueResult?.totalRevenue || 0);

    // Today Revenue
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayRevenueResult = await this.orderRepo
      .createQueryBuilder('order')
      .select('SUM(order.total)', 'todayRevenue')
      .where('order.orderStatus = :status', { status: OrderStatus.COMPLETED })
      .andWhere('order.createdAt >= :todayStart', { todayStart })
      .getRawOne();

    const todayRevenue = Number(todayRevenueResult?.todayRevenue || 0);

    // Top 5 selling products
    const topProductsRaw = await this.orderItemRepo
      .createQueryBuilder('item')
      .innerJoin('item.variant', 'variant')
      .innerJoin('variant.product', 'product')
      .innerJoin('item.order', 'order')
      .select('product.name', 'productName')
      .addSelect('SUM(item.quantity)', 'totalSold')
      .addSelect('SUM(item.lineTotal)', 'totalRevenue')
      .where('order.orderStatus = :status', { status: OrderStatus.COMPLETED })
      .groupBy('product.productId')
      .orderBy('totalSold', 'DESC')
      .limit(5)
      .getRawMany();

    const topProducts = topProductsRaw.map((p) => ({
      productName: p.productName,
      totalSold: Number(p.totalSold || 0),
      totalRevenue: Number(p.totalRevenue || 0)
    }));

    // Revenue by day (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const dailyRaw = await this.orderRepo
      .createQueryBuilder('order')
      .select("DATE_FORMAT(order.createdAt, '%Y-%m-%d')", 'date')
      .addSelect('COUNT(order.orderId)', 'orders')
      .addSelect(
        `SUM(CASE WHEN order.orderStatus = '${OrderStatus.COMPLETED}' THEN order.total ELSE 0 END)`,
        'revenue'
      )
      .where('order.createdAt >= :sevenDaysAgo', { sevenDaysAgo })
      .groupBy("DATE_FORMAT(order.createdAt, '%Y-%m-%d')")
      .orderBy('date', 'ASC')
      .getRawMany();

    const dailyMap = new Map<string, { orders: number; revenue: number }>();
    for (const row of dailyRaw) {
      dailyMap.set(row.date, {
        orders: Number(row.orders || 0),
        revenue: Number(row.revenue || 0)
      });
    }

    const revenueByDay: { date: string; label: string; orders: number; revenue: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      const found = dailyMap.get(key);
      revenueByDay.push({
        date: key,
        label: `${dd}/${mm}`,
        orders: found?.orders ?? 0,
        revenue: found?.revenue ?? 0
      });
    }

    return {
      totalOrders,
      totalProducts,
      totalUsers,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      guestOrders,
      memberOrders,
      totalRevenue,
      todayRevenue,
      topProducts,
      revenueByDay
    };
  }

  // 2. ORDER MANAGEMENT
  async getOrders(status?: string, search?: string, customerType?: string) {
    const qb = this.orderRepo
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.user', 'user')
      .leftJoinAndSelect('order.store', 'store')
      .orderBy('order.createdAt', 'DESC');

    if (status) {
      qb.andWhere('order.orderStatus = :status', { status });
    }

    if (customerType === 'guest') {
      qb.andWhere('order.userId IS NULL');
    } else if (customerType === 'member') {
      qb.andWhere('order.userId IS NOT NULL');
    }

    if (search) {
      qb.andWhere(
        '(order.orderCode LIKE :search OR order.shipReceiverName LIKE :search OR order.shipPhone LIKE :search OR user.fullName LIKE :search OR user.email LIKE :search)',
        { search: `%${search}%` }
      );
    }

    const orders = await qb.getMany();
    const orderIds = orders.map((o) => o.orderId);
    const payments = orderIds.length
      ? await this.paymentRepo.find({ where: { orderId: In(orderIds) } })
      : [];
    const paymentByOrder = new Map(payments.map((p) => [p.orderId, p]));

    return orders.map((order) => {
      const payment = paymentByOrder.get(order.orderId);
      return {
        orderId: order.orderId,
        orderCode: order.orderCode,
        total: Number(order.total),
        subtotal: Number(order.subtotal),
        discount: Number(order.discount),
        shippingFee: Number(order.shippingFee),
        orderStatus: order.orderStatus,
        paymentMethod: order.paymentMethod,
        paymentStatus: payment?.status ?? PaymentStatus.PENDING,
        createdAt: order.createdAt,
        shipReceiverName: order.shipReceiverName,
        shipPhone: order.shipPhone,
        customerName:
          order.user?.fullName ?? order.guestName ?? order.shipReceiverName ?? 'Khách vãng lai',
        customerEmail: order.user?.email ?? order.guestEmail ?? null,
        isGuest: order.userId == null,
        storeName: order.store?.storeName ?? 'Hệ thống'
      };
    });
  }

  async getOrderDetail(id: number) {
    const order = await this.orderRepo.findOne({
      where: { orderId: id },
      relations: ['user', 'address', 'coupon', 'store']
    });

    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    const items = await this.orderItemRepo.find({
      where: { orderId: id },
      relations: ['variant', 'variant.product']
    });

    const itemsWithToppings = await Promise.all(
      items.map(async (item) => {
        const toppings = await this.orderItemToppingRepo.find({
          where: { orderItemId: item.orderItemId },
          relations: ['topping']
        });
        return {
          orderItemId: item.orderItemId,
          productName: item.variant?.product?.name || 'Sản phẩm',
          size: item.variant?.size || 'M',
          sku: item.variant?.sku || '',
          unitPrice: Number(item.unitPrice),
          quantity: item.quantity,
          lineTotal: Number(item.lineTotal),
          sugarLevel: item.sugarLevel,
          iceLevel: item.iceLevel,
          note: item.note,
          toppings: toppings.map((t) => ({
            name: t.topping?.name || 'Topping',
            quantity: t.quantity,
            price: Number(t.price)
          }))
        };
      })
    );

    const [history, payment] = await Promise.all([
      this.historyRepo.find({
        where: { orderId: id },
        order: { createdAt: 'ASC' }
      }),
      this.paymentRepo.findOne({ where: { orderId: id } })
    ]);

    return {
      orderId: order.orderId,
      orderCode: order.orderCode,
      isGuest: order.userId == null,
      subtotal: Number(order.subtotal),
      discount: Number(order.discount),
      shippingFee: Number(order.shippingFee),
      total: Number(order.total),
      orderStatus: order.orderStatus,
      paymentMethod: order.paymentMethod,
      paymentStatus: payment?.status ?? PaymentStatus.PENDING,
      payment: payment
        ? {
            paymentId: payment.paymentId,
            method: payment.method,
            amount: Number(payment.amount),
            status: payment.status,
            paidAt: payment.paidAt
          }
        : null,
      note: order.note,
      createdAt: order.createdAt,
      customer: {
        fullName: order.user?.fullName || order.guestName || order.shipReceiverName || 'Khách vãng lai',
        email: order.user?.email || order.guestEmail || '',
        phone: order.user?.phone || order.guestPhone || order.shipPhone || ''
      },
      shipping: {
        receiverName: order.shipReceiverName,
        phone: order.shipPhone,
        street: order.shipStreet,
        ward: order.shipWard,
        district: order.shipDistrict,
        province: order.shipProvince
      },
      store: order.store ? { storeId: order.store.storeId, storeName: order.store.storeName } : null,
      coupon: order.coupon ? { code: order.coupon.code, discountValue: Number(order.coupon.discountValue) } : null,
      items: itemsWithToppings,
      history: history.map((h) => ({
        status: h.status,
        note: h.note,
        createdAt: h.createdAt
      }))
    };
  }

  async updateOrderStatus(orderId: number, status: string, note?: string) {
    const order = await this.orderRepo.findOne({ where: { orderId } });
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    if (!Object.values(OrderStatus).includes(status as OrderStatus)) {
      throw new BadRequestException('Trạng thái không hợp lệ');
    }

    order.orderStatus = status as OrderStatus;
    await this.orderRepo.save(order);

    await this.historyRepo.save({
      orderId: order.orderId,
      status: status as OrderStatus,
      note: note || null,
      createdBy: null
    });

    return {
      message: 'Cập nhật trạng thái thành công',
      orderId,
      orderStatus: status
    };
  }

  async updatePaymentStatus(orderId: number, status: string) {
    if (!Object.values(PaymentStatus).includes(status as PaymentStatus)) {
      throw new BadRequestException('Trạng thái thanh toán không hợp lệ');
    }
    const payment = await this.paymentRepo.findOne({ where: { orderId } });
    if (!payment) {
      throw new NotFoundException('Không tìm thấy thông tin thanh toán của đơn hàng');
    }
    payment.status = status as PaymentStatus;
    if (status === PaymentStatus.PAID && !payment.paidAt) {
      payment.paidAt = new Date();
    }
    await this.paymentRepo.save(payment);
    return { message: 'Đã cập nhật trạng thái thanh toán', orderId, status: payment.status };
  }

  // 3. PRODUCT, VARIANT & TOPPING MANAGEMENT
  async getProductsAdmin() {
    const products = await this.productRepo.find({
      relations: ['category'],
      order: { createdAt: 'DESC' }
    });

    const result = [];
    for (const product of products) {
      const variants = await this.variantRepo.find({
        where: { productId: product.productId }
      });

      const productToppings = await this.productToppingRepo.find({
        where: { productId: product.productId },
        relations: ['topping']
      });

      const minPrice = variants.length
        ? Math.min(...variants.map((v) => Number(v.price)))
        : 0;

      result.push({
        productId: product.productId,
        categoryId: product.categoryId,
        categoryName: product.category?.categoryName ?? null,
        name: product.name,
        slug: product.slug,
        description: product.description,
        thumbnail: product.thumbnail,
        status: product.status,
        minPrice,
        variants: variants.map((v) => ({
          variantId: v.variantId,
          size: v.size,
          price: Number(v.price),
          sku: v.sku,
          status: v.status
        })),
        toppingIds: productToppings.map((pt) => pt.toppingId),
        toppings: productToppings.map((pt) => pt.topping?.name).filter(Boolean)
      });
    }

    return result;
  }

  async saveProduct(body: any) {
    const { productId, categoryId, name, slug, description, thumbnail, variants, toppingIds } = body;

    let product: Product;
    if (productId) {
      const existing = await this.productRepo.findOne({ where: { productId } });
      if (!existing) throw new NotFoundException('Không tìm thấy sản phẩm');
      existing.categoryId = categoryId;
      existing.name = name;
      existing.slug = slug;
      existing.description = description || '';
      if (thumbnail) existing.thumbnail = thumbnail;
      product = await this.productRepo.save(existing);
    } else {
      product = await this.productRepo.save({
        categoryId,
        name,
        slug,
        description: description || '',
        thumbnail: thumbnail || '/images/products/default.jpg',
        status: RecordStatus.ACTIVE
      });
    }

    // Process Variants
    if (Array.isArray(variants) && variants.length > 0) {
      for (const v of variants) {
        if (v.variantId) {
          await this.variantRepo.update(
            { variantId: v.variantId },
            { size: v.size, price: v.price, sku: v.sku || `${slug}-${v.size}` }
          );
        } else {
          const newVariant = await this.variantRepo.save({
            productId: product.productId,
            size: v.size,
            price: v.price,
            costPrice: '0',
            sku: v.sku || `${slug}-${v.size}-${Date.now()}`,
            status: RecordStatus.ACTIVE
          });

          // Ensure inventory record exists
          const existingInv = await this.inventoryRepo.findOne({ where: { variantId: newVariant.variantId } });
          if (!existingInv) {
            await this.inventoryRepo.save({
              variantId: newVariant.variantId,
              quantity: 100,
              minQuantity: 10
            });
          }
        }
      }
    }

    // Process Toppings assignment
    if (Array.isArray(toppingIds)) {
      await this.productToppingRepo.delete({ productId: product.productId });
      for (const topId of toppingIds) {
        await this.productToppingRepo.save({
          productId: product.productId,
          toppingId: Number(topId)
        });
      }
    }

    return { message: 'Lưu sản phẩm thành công', productId: product.productId };
  }

  async toggleProductStatus(id: number) {
    const product = await this.productRepo.findOne({ where: { productId: id } });
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');

    product.status = product.status === RecordStatus.ACTIVE ? RecordStatus.INACTIVE : RecordStatus.ACTIVE;
    await this.productRepo.save(product);
    return { message: 'Đổi trạng thái thành công', status: product.status };
  }

  // TOPPINGS
  async getToppings() {
    const toppings = await this.toppingRepo.find({ order: { toppingId: 'DESC' } });
    return toppings.map((t) => ({
      toppingId: t.toppingId,
      name: t.name,
      price: Number(t.price),
      image: t.image,
      status: t.status
    }));
  }

  async saveTopping(body: any) {
    const { toppingId, name, price, image } = body;
    if (toppingId) {
      await this.toppingRepo.update({ toppingId }, { name, price, image });
    } else {
      await this.toppingRepo.save({
        name,
        price,
        image: image || null,
        status: RecordStatus.ACTIVE
      });
    }
    return { message: 'Lưu topping thành công' };
  }

  async toggleToppingStatus(id: number) {
    const topping = await this.toppingRepo.findOne({ where: { toppingId: id } });
    if (!topping) throw new NotFoundException('Không tìm thấy topping');
    topping.status = topping.status === RecordStatus.ACTIVE ? RecordStatus.INACTIVE : RecordStatus.ACTIVE;
    await this.toppingRepo.save(topping);
    return { message: 'Đổi trạng thái topping thành công', status: topping.status };
  }

  // 4. CATEGORIES
  async getCategories() {
    const categories = await this.categoryRepo.find({ order: { categoryName: 'ASC' } });
    return Promise.all(
      categories.map(async (cat) => {
        const count = await this.productRepo.count({ where: { categoryId: cat.categoryId } });
        return {
          categoryId: cat.categoryId,
          categoryName: cat.categoryName,
          description: cat.description,
          status: cat.status,
          productCount: count
        };
      })
    );
  }

  async saveCategory(body: any) {
    const { categoryId, categoryName, description } = body;
    if (categoryId) {
      await this.categoryRepo.update({ categoryId }, { categoryName, description });
    } else {
      await this.categoryRepo.save({ categoryName, description, status: RecordStatus.ACTIVE });
    }
    return { message: 'Lưu danh mục thành công' };
  }

  async toggleCategoryStatus(id: number) {
    const cat = await this.categoryRepo.findOne({ where: { categoryId: id } });
    if (!cat) throw new NotFoundException('Không tìm thấy danh mục');
    cat.status = cat.status === RecordStatus.ACTIVE ? RecordStatus.INACTIVE : RecordStatus.ACTIVE;
    await this.categoryRepo.save(cat);
    return { message: 'Đổi trạng thái danh mục thành công', status: cat.status };
  }

  // 5. USERS & ROLES
  async getUsers(search?: string, roleId?: number) {
    const qb = this.userRepo.createQueryBuilder('user').leftJoinAndSelect('user.role', 'role').orderBy('user.createdAt', 'DESC');

    if (search) {
      qb.andWhere('(user.fullName LIKE :search OR user.email LIKE :search OR user.phone LIKE :search)', {
        search: `%${search}%`
      });
    }

    if (roleId) {
      qb.andWhere('user.roleId = :roleId', { roleId });
    }

    const users = await qb.getMany();
    const roles = await this.roleRepo.find();

    const userList = await Promise.all(
      users.map(async (u) => {
        const orderCount = await this.orderRepo.count({ where: { userId: u.userId } });
        return {
          userId: u.userId,
          fullName: u.fullName,
          email: u.email,
          phone: u.phone,
          roleId: u.roleId,
          roleName: u.role?.roleName || 'customer',
          totalPoint: u.totalPoint,
          status: u.status,
          createdAt: u.createdAt,
          orderCount
        };
      })
    );

    return { users: userList, roles };
  }

  async updateUserRole(userId: number, roleId: number) {
    const user = await this.userRepo.findOne({ where: { userId } });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    user.roleId = roleId;
    await this.userRepo.save(user);
    return { message: 'Cập nhật quyền thành công' };
  }

  async toggleUserStatus(userId: number) {
    const user = await this.userRepo.findOne({ where: { userId } });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    user.status = user.status === RecordStatus.ACTIVE ? RecordStatus.INACTIVE : RecordStatus.ACTIVE;
    await this.userRepo.save(user);
    return { message: 'Đổi trạng thái tài khoản thành công', status: user.status };
  }

  // 6. COUPONS / PROMOTIONS
  async getCoupons() {
    const coupons = await this.couponRepo.find({ order: { couponId: 'DESC' } });
    return coupons.map((c) => ({
      couponId: c.couponId,
      code: c.code,
      discountType: c.discountType,
      discountValue: Number(c.discountValue),
      minOrder: Number(c.minOrder),
      maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
      quantity: c.quantity,
      startDate: c.startDate,
      endDate: c.endDate,
      status: c.status
    }));
  }

  async saveCoupon(body: any) {
    const { couponId, code, discountType, discountValue, minOrder, maxDiscount, quantity, startDate, endDate } = body;
    if (couponId) {
      await this.couponRepo.update(
        { couponId },
        {
          code,
          discountType,
          discountValue,
          minOrder,
          maxDiscount: maxDiscount || null,
          quantity,
          startDate: new Date(startDate),
          endDate: new Date(endDate)
        }
      );
    } else {
      await this.couponRepo.save({
        code,
        discountType,
        discountValue,
        minOrder: minOrder || 0,
        maxDiscount: maxDiscount || null,
        quantity: quantity || 100,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        status: RecordStatus.ACTIVE
      });
    }
    return { message: 'Lưu mã giảm giá thành công' };
  }

  async toggleCouponStatus(id: number) {
    const coupon = await this.couponRepo.findOne({ where: { couponId: id } });
    if (!coupon) throw new NotFoundException('Không tìm thấy mã giảm giá');
    coupon.status = coupon.status === RecordStatus.ACTIVE ? RecordStatus.INACTIVE : RecordStatus.ACTIVE;
    await this.couponRepo.save(coupon);
    return { message: 'Đổi trạng thái mã thành công', status: coupon.status };
  }

  async deleteCoupon(id: number) {
    await this.couponRepo.delete({ couponId: id });
    return { message: 'Xóa mã giảm giá thành công' };
  }

  // 7. INVENTORY MANAGEMENT
  async getInventory() {
    const variants = await this.variantRepo.find({
      relations: ['product'],
      order: { productId: 'DESC' }
    });

    const result = [];
    for (const v of variants) {
      let inv = await this.inventoryRepo.findOne({ where: { variantId: v.variantId } });
      if (!inv) {
        inv = await this.inventoryRepo.save({
          variantId: v.variantId,
          quantity: 100,
          minQuantity: 10
        });
      }

      result.push({
        inventoryId: inv.inventoryId,
        variantId: v.variantId,
        productName: v.product?.name || 'Sản phẩm',
        size: v.size,
        sku: v.sku,
        price: Number(v.price),
        quantity: inv.quantity,
        minQuantity: inv.minQuantity,
        updatedAt: inv.updatedAt,
        status: inv.quantity <= 0 ? 'out_of_stock' : inv.quantity <= inv.minQuantity ? 'low_stock' : 'in_stock'
      });
    }

    return result;
  }

  async updateInventory(variantId: number, quantity: number, type: string = 'import', note?: string) {
    let inv = await this.inventoryRepo.findOne({ where: { variantId } });
    if (!inv) {
      inv = await this.inventoryRepo.save({
        variantId,
        quantity: 0,
        minQuantity: 10
      });
    }

    const change = Number(quantity);
    if (type === 'import') {
      inv.quantity += change;
    } else if (type === 'set') {
      inv.quantity = change;
    } else {
      inv.quantity = Math.max(0, inv.quantity - change);
    }

    await this.inventoryRepo.save(inv);

    await this.inventoryTxRepo.save({
      inventoryId: inv.inventoryId,
      type: type === 'import' ? InventoryTransactionType.IMPORT : InventoryTransactionType.EXPORT,
      quantityChange: change,
      note: note || 'Cập nhật kho từ Admin',
      createdBy: null
    });

    return { message: 'Cập nhật số lượng kho thành công', quantity: inv.quantity };
  }

  // 8. BANNERS
  async getBanners() {
    return this.bannerRepo.find({ order: { sortOrder: 'ASC' } });
  }

  async saveBanner(body: any) {
    const { bannerId, image, title, link, sortOrder } = body;
    if (bannerId) {
      await this.bannerRepo.update({ bannerId }, { image, title, link, sortOrder });
    } else {
      await this.bannerRepo.save({
        image,
        title: title || null,
        link: link || null,
        sortOrder: sortOrder || 0,
        status: RecordStatus.ACTIVE
      });
    }
    return { message: 'Lưu banner thành công' };
  }

  async toggleBannerStatus(id: number) {
    const b = await this.bannerRepo.findOne({ where: { bannerId: id } });
    if (!b) throw new NotFoundException('Không tìm thấy banner');
    b.status = b.status === RecordStatus.ACTIVE ? RecordStatus.INACTIVE : RecordStatus.ACTIVE;
    await this.bannerRepo.save(b);
    return { message: 'Đổi trạng thái banner thành công', status: b.status };
  }

  async deleteBanner(id: number) {
    await this.bannerRepo.delete({ bannerId: id });
    return { message: 'Xóa banner thành công' };
  }

  // 9. REVIEWS
  async getReviews() {
    const reviews = await this.reviewRepo.find({
      relations: ['product', 'user'],
      order: { createdAt: 'DESC' }
    });

    return reviews.map((r) => ({
      reviewId: r.reviewId,
      productName: r.product?.name || 'Sản phẩm',
      userName: r.user?.fullName || 'Khách hàng',
      rating: r.rating,
      comment: r.comment,
      reply: r.reply,
      replyAt: r.replyAt,
      createdAt: r.createdAt
    }));
  }

  async replyReview(reviewId: number, reply: string, adminUserId?: number) {
    const rev = await this.reviewRepo.findOne({ where: { reviewId } });
    if (!rev) throw new NotFoundException('Không tìm thấy đánh giá');

    rev.reply = reply;
    rev.replyAt = new Date();
    if (adminUserId) rev.repliedBy = adminUserId;
    await this.reviewRepo.save(rev);
    return { message: 'Phản hồi đánh giá thành công' };
  }

  async deleteReview(reviewId: number) {
    await this.reviewRepo.delete({ reviewId });
    return { message: 'Xóa đánh giá thành công' };
  }

  // 10. STORES
  async getStores() {
    return this.storeRepo.find({ order: { storeId: 'ASC' } });
  }

  async saveStore(body: any) {
    const { storeId, storeName, phone, address, latitude, longitude } = body;
    if (storeId) {
      await this.storeRepo.update({ storeId }, { storeName, phone, address, latitude, longitude });
    } else {
      await this.storeRepo.save({
        storeName,
        phone,
        address,
        latitude: latitude || '10.7731000',
        longitude: longitude || '106.7042000',
        status: RecordStatus.ACTIVE
      });
    }
    return { message: 'Lưu chi nhánh cửa hàng thành công' };
  }

  async toggleStoreStatus(id: number) {
    const st = await this.storeRepo.findOne({ where: { storeId: id } });
    if (!st) throw new NotFoundException('Không tìm thấy cửa hàng');
    st.status = st.status === RecordStatus.ACTIVE ? RecordStatus.INACTIVE : RecordStatus.ACTIVE;
    await this.storeRepo.save(st);
    return { message: 'Đổi trạng thái cửa hàng thành công', status: st.status };
  }
}
