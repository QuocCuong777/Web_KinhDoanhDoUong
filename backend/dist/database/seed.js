"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcrypt = __importStar(require("bcrypt"));
const data_source_1 = require("./data-source");
const entities_1 = require("../entities");
const enums_1 = require("../common/enums");
async function clearDatabase() {
    await data_source_1.AppDataSource.query('SET FOREIGN_KEY_CHECKS = 0');
    const tables = [
        'order_status_histories',
        'order_item_toppings',
        'order_items',
        'payments',
        'coupon_usages',
        'reviews',
        'reward_points',
        'cart_item_toppings',
        'cart_items',
        'shopping_carts',
        'favorites',
        'notifications',
        'inventory_transactions',
        'inventory',
        'orders',
        'product_toppings',
        'product_images',
        'product_variants',
        'products',
        'categories',
        'addresses',
        'users',
        'roles',
        'toppings',
        'coupons',
        'stores',
        'banners'
    ];
    for (const table of tables) {
        await data_source_1.AppDataSource.query(`TRUNCATE TABLE \`${table}\``);
    }
    await data_source_1.AppDataSource.query('SET FOREIGN_KEY_CHECKS = 1');
}
async function seed() {
    await data_source_1.AppDataSource.initialize();
    console.log('Connected to MySQL:', process.env.DB_NAME || 'CoffeeShopDB');
    const tables = await data_source_1.AppDataSource.query("SHOW TABLES LIKE 'roles'");
    if (tables.length === 0) {
        console.log('Tao bang database...');
        await data_source_1.AppDataSource.synchronize();
    }
    const roleRepo = data_source_1.AppDataSource.getRepository(entities_1.Role);
    const existingRoles = await roleRepo.count();
    if (existingRoles > 0 && process.env.FORCE_SEED !== 'true') {
        console.log('Database da co du lieu. Dat FORCE_SEED=true de seed lai.');
        await data_source_1.AppDataSource.destroy();
        return;
    }
    if (existingRoles > 0) {
        console.log('Xoa du lieu cu...');
        await clearDatabase();
    }
    const passwordHash = await bcrypt.hash('123456', 10);
    const roles = await roleRepo.save([
        { roleName: 'admin', description: 'Quan tri he thong' },
        { roleName: 'staff', description: 'Nhan vien cua hang' },
        { roleName: 'customer', description: 'Khach hang' }
    ]);
    const adminRole = roles.find((r) => r.roleName === 'admin');
    const customerRole = roles.find((r) => r.roleName === 'customer');
    const userRepo = data_source_1.AppDataSource.getRepository(entities_1.User);
    const users = await userRepo.save([
        {
            roleId: adminRole.roleId,
            fullName: 'Admin Coffee Shop',
            email: 'admin@coffeeshop.vn',
            phone: '0901000001',
            passwordHash,
            gender: enums_1.Gender.MALE,
            totalPoint: 0,
            status: enums_1.RecordStatus.ACTIVE
        },
        {
            roleId: customerRole.roleId,
            fullName: 'Nguyen Van A',
            email: 'khachhang@coffeeshop.vn',
            phone: '0902000002',
            passwordHash,
            gender: enums_1.Gender.MALE,
            birthday: '2000-05-15',
            totalPoint: 120,
            status: enums_1.RecordStatus.ACTIVE
        }
    ]);
    const customer = users[1];
    const storeRepo = data_source_1.AppDataSource.getRepository(entities_1.Store);
    const store = await storeRepo.save({
        storeName: 'Coffee Shop - Chi nhanh Quan 1',
        phone: '02838223344',
        address: '123 Nguyen Hue, Quan 1, TP.HCM',
        latitude: '10.7731000',
        longitude: '106.7042000',
        status: enums_1.RecordStatus.ACTIVE
    });
    const categoryRepo = data_source_1.AppDataSource.getRepository(entities_1.Category);
    const categories = await categoryRepo.save([
        {
            categoryName: 'Ca phe',
            description: 'Ca phe phong cach',
            status: enums_1.RecordStatus.ACTIVE
        },
        {
            categoryName: 'Tra',
            description: 'Tra trai cay, tra sua',
            status: enums_1.RecordStatus.ACTIVE
        },
        {
            categoryName: 'Sinh to & Nuoc ep',
            description: 'Sinh to tuoi, nuoc ep trai cay',
            status: enums_1.RecordStatus.ACTIVE
        }
    ]);
    const coffeeCat = categories[0];
    const teaCat = categories[1];
    const smoothieCat = categories[2];
    const productRepo = data_source_1.AppDataSource.getRepository(entities_1.Product);
    const products = await productRepo.save([
        {
            categoryId: coffeeCat.categoryId,
            name: 'Ca phe sua da',
            slug: 'ca-phe-sua-da',
            description: 'Ca phe phin ket hop sua dac thom ngon.',
            thumbnail: '/images/products/ca-phe-sua-da.jpg',
            status: enums_1.RecordStatus.ACTIVE
        },
        {
            categoryId: teaCat.categoryId,
            name: 'Tra sua tran chau',
            slug: 'tra-sua-tran-chau',
            description: 'Tra sua dai loan, tran chau mem.',
            thumbnail: '/images/products/tra-sua-tran-chau.jpg',
            status: enums_1.RecordStatus.ACTIVE
        },
        {
            categoryId: smoothieCat.categoryId,
            name: 'Sinh to bo',
            slug: 'sinh-to-bo',
            description: 'Sinh to bo tuoi, beo ngay.',
            thumbnail: '/images/products/sinh-to-bo.jpg',
            status: enums_1.RecordStatus.ACTIVE
        },
        {
            categoryId: coffeeCat.categoryId,
            name: 'Bac xiu',
            slug: 'bac-xiu',
            description: 'Ca phe sua nong thom beo.',
            thumbnail: '/images/products/bac-xiu.jpg',
            status: enums_1.RecordStatus.ACTIVE
        }
    ]);
    const imageRepo = data_source_1.AppDataSource.getRepository(entities_1.ProductImage);
    await imageRepo.save(products.map((product, index) => ({
        productId: product.productId,
        imageUrl: product.thumbnail || `/images/products/default-${index + 1}.jpg`,
        sortOrder: 0
    })));
    const variantRepo = data_source_1.AppDataSource.getRepository(entities_1.ProductVariant);
    const variants = await variantRepo.save([
        { productId: products[0].productId, size: 'S', price: '25000', costPrice: '12000', sku: 'CF-SD-S', status: enums_1.RecordStatus.ACTIVE },
        { productId: products[0].productId, size: 'M', price: '30000', costPrice: '14000', sku: 'CF-SD-M', status: enums_1.RecordStatus.ACTIVE },
        { productId: products[0].productId, size: 'L', price: '35000', costPrice: '16000', sku: 'CF-SD-L', status: enums_1.RecordStatus.ACTIVE },
        { productId: products[1].productId, size: 'M', price: '35000', costPrice: '15000', sku: 'TS-TC-M', status: enums_1.RecordStatus.ACTIVE },
        { productId: products[1].productId, size: 'L', price: '40000', costPrice: '17000', sku: 'TS-TC-L', status: enums_1.RecordStatus.ACTIVE },
        { productId: products[2].productId, size: 'M', price: '45000', costPrice: '20000', sku: 'ST-BO-M', status: enums_1.RecordStatus.ACTIVE },
        { productId: products[3].productId, size: 'S', price: '27000', costPrice: '12000', sku: 'BX-S', status: enums_1.RecordStatus.ACTIVE },
        { productId: products[3].productId, size: 'M', price: '32000', costPrice: '14000', sku: 'BX-M', status: enums_1.RecordStatus.ACTIVE },
        { productId: products[3].productId, size: 'L', price: '37000', costPrice: '16000', sku: 'BX-L', status: enums_1.RecordStatus.ACTIVE }
    ]);
    const toppingRepo = data_source_1.AppDataSource.getRepository(entities_1.Topping);
    const toppings = await toppingRepo.save([
        { name: 'Tran chau den', price: '5000', status: enums_1.RecordStatus.ACTIVE },
        { name: 'Tran chau trang', price: '5000', status: enums_1.RecordStatus.ACTIVE },
        { name: 'Kem cheese', price: '8000', status: enums_1.RecordStatus.ACTIVE },
        { name: 'Thach dua', price: '6000', status: enums_1.RecordStatus.ACTIVE },
        { name: 'Hat sen', price: '7000', status: enums_1.RecordStatus.ACTIVE }
    ]);
    const productToppingRepo = data_source_1.AppDataSource.getRepository(entities_1.ProductTopping);
    const teaProduct = products[1];
    const smoothieProduct = products[2];
    await productToppingRepo.save([
        { productId: teaProduct.productId, toppingId: toppings[0].toppingId },
        { productId: teaProduct.productId, toppingId: toppings[1].toppingId },
        { productId: teaProduct.productId, toppingId: toppings[2].toppingId },
        { productId: smoothieProduct.productId, toppingId: toppings[3].toppingId },
        { productId: smoothieProduct.productId, toppingId: toppings[4].toppingId }
    ]);
    const inventoryRepo = data_source_1.AppDataSource.getRepository(entities_1.Inventory);
    const invTxRepo = data_source_1.AppDataSource.getRepository(entities_1.InventoryTransaction);
    for (const variant of variants) {
        const inventory = await inventoryRepo.save({
            variantId: variant.variantId,
            quantity: 100,
            minQuantity: 10
        });
        await invTxRepo.save({
            variantId: variant.variantId,
            type: enums_1.InventoryTransactionType.IMPORT,
            quantity: inventory.quantity,
            reason: 'Nhap kho ban dau'
        });
    }
    const couponRepo = data_source_1.AppDataSource.getRepository(entities_1.Coupon);
    const now = new Date();
    const nextYear = new Date(now);
    nextYear.setFullYear(now.getFullYear() + 1);
    await couponRepo.save([
        {
            code: 'WELCOME10',
            discountType: enums_1.DiscountType.PERCENT,
            discountValue: '10',
            minOrder: '50000',
            maxDiscount: '30000',
            quantity: 100,
            startDate: now,
            endDate: nextYear,
            status: enums_1.RecordStatus.ACTIVE
        },
        {
            code: 'FREESHIP',
            discountType: enums_1.DiscountType.FIXED,
            discountValue: '15000',
            minOrder: '80000',
            maxDiscount: null,
            quantity: 50,
            startDate: now,
            endDate: nextYear,
            status: enums_1.RecordStatus.ACTIVE
        }
    ]);
    const bannerRepo = data_source_1.AppDataSource.getRepository(entities_1.Banner);
    await bannerRepo.save([
        {
            image: '/images/banners/banner-1.jpg',
            title: 'Uong ngon - Giao nhanh',
            link: '/products',
            sortOrder: 1,
            startDate: now,
            endDate: nextYear,
            status: enums_1.RecordStatus.ACTIVE
        },
        {
            image: '/images/banners/banner-2.jpg',
            title: 'Giam 10% don dau tien',
            link: '/promotions',
            sortOrder: 2,
            startDate: now,
            endDate: nextYear,
            status: enums_1.RecordStatus.ACTIVE
        }
    ]);
    const addressRepo = data_source_1.AppDataSource.getRepository(entities_1.Address);
    await addressRepo.save({
        userId: customer.userId,
        receiverName: customer.fullName,
        phone: customer.phone || '0902000002',
        province: 'Ho Chi Minh',
        district: 'Quan 1',
        ward: 'Ben Nghe',
        street: '45 Le Loi',
        isDefault: true
    });
    const cartRepo = data_source_1.AppDataSource.getRepository(entities_1.ShoppingCart);
    const cart = await cartRepo.save({ userId: customer.userId });
    const cartItemRepo = data_source_1.AppDataSource.getRepository(entities_1.CartItem);
    const teaVariantM = variants.find((v) => v.sku === 'TS-TC-M');
    const cartItem = await cartItemRepo.save({
        cartId: cart.cartId,
        variantId: teaVariantM.variantId,
        quantity: 2,
        sugarLevel: '70%',
        iceLevel: 'It da',
        note: 'It duong'
    });
    const cartItemToppingRepo = data_source_1.AppDataSource.getRepository(entities_1.CartItemTopping);
    await cartItemToppingRepo.save({
        cartItemId: cartItem.cartItemId,
        toppingId: toppings[0].toppingId,
        quantity: 1
    });
    console.log('Seed thanh cong!');
    console.log('--- Tai khoan demo ---');
    console.log('Admin:    admin@coffeeshop.vn / 123456');
    console.log('Khach:    khachhang@coffeeshop.vn / 123456');
    console.log(`Store ID: ${store.storeId}`);
    console.log(`Products: ${products.length}, Variants: ${variants.length}, Toppings: ${toppings.length}`);
    await data_source_1.AppDataSource.destroy();
}
seed().catch((error) => {
    console.error('Seed that bai:', error);
    process.exit(1);
});
