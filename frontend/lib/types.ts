export interface Banner {
  bannerId: number;
  image: string;
  title: string | null;
  link: string | null;
  sortOrder: number;
}

export interface CouponValidationResult {
  code: string;
  discountType: string;
  discountValue: number;
  isFreeship: boolean;
  discount: number;
  shippingFee: number;
  message: string;
}

export interface AiProductSuggestion {
  productId: number;
  name: string;
  slug: string;
  categoryName: string | null;
  thumbnail: string | null;
  minPrice: number;
  defaultVariantId: number | null;
  defaultSize: string | null;
}

export interface AiChatResponse {
  reply: string;
  products: AiProductSuggestion[];
  quickReplies?: string[];
  mode: 'gemini' | 'fallback' | 'guardrail';
}

export interface Category {
  categoryId: number;
  parentId: number | null;
  categoryName: string;
  image: string | null;
  description: string | null;
  status: string;
}

export interface ProductSummary {
  productId: number;
  categoryId: number;
  categoryName: string | null;
  name: string;
  slug: string;
  description: string | null;
  thumbnail: string | null;
  status: string;
  minPrice: number;
  variantCount: number;
}

export interface ProductVariant {
  variantId: number;
  size: string;
  price: number;
  costPrice: number;
  sku: string;
  status: string;
}

export interface ProductTopping {
  toppingId: number;
  name: string;
  price: number;
  image: string | null;
}

export interface ProductDetail {
  productId: number;
  categoryId: number;
  categoryName: string | null;
  name: string;
  slug: string;
  description: string | null;
  thumbnail: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  variants: ProductVariant[];
  images: { imageId: number; imageUrl: string; sortOrder: number }[];
  toppings: ProductTopping[];
}

export interface AuthResponse {
  accessToken: string;
  user: {
    userId: number;
    fullName: string;
    email: string;
    role: string;
  };
}

export interface CartItem {
  cartItemId: number;
  localId?: string;
  variantId: number;
  productId: number;
  productName: string;
  thumbnail?: string | null;
  size: string;
  unitPrice: number;
  quantity: number;
  sugarLevel: string | null;
  iceLevel: string | null;
  note: string | null;
  toppings: { toppingId: number; name: string; price: number; quantity: number }[];
  lineTotal: number;
}

export interface Cart {
  cartId: number;
  items: CartItem[];
  subtotal: number;
}

export interface Address {
  addressId: number;
  userId: number;
  receiverName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  street: string;
  isDefault: boolean;
}

export interface Order {
  orderId: number;
  orderCode: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  orderStatus: string;
  note: string | null;
  shipReceiverName: string | null;
  shipPhone: string | null;
  shipProvince: string | null;
  shipDistrict: string | null;
  shipWard: string | null;
  shipStreet: string | null;
  createdAt: string;
}

export interface OrderDetail extends Order {
  pointsEarned?: number;
  isGuest?: boolean;
  checkoutUrl?: string;
  bankTransferInfo?: {
    provider: string;
    qrDataUrl: string;
    bankName: string;
    accountNo: string;
    accountName: string;
    amount: number;
    transferContent: string;
  } | null;
  items: {
    orderItemId: number;
    variantId: number;
    productName?: string;
    size?: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    sugarLevel: string | null;
    iceLevel: string | null;
    note: string | null;
    toppings: { toppingId: number; name?: string; quantity: number; price: number }[];
  }[];
  payment: {
    paymentId: number;
    method: string;
    amount: number;
    status: string;
  } | null;
  statusHistories: { status: string; createdAt: string }[];
}
