export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other'
}

export enum RecordStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive'
}

export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PREPARING = 'preparing',
  SHIPPING = 'shipping',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum PaymentMethod {
  COD = 'cod',
  MOMO = 'momo',
  VNPAY = 'vnpay',
  BANK_TRANSFER = 'bank_transfer'
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded'
}

export enum DiscountType {
  PERCENT = 'percent',
  FIXED = 'fixed'
}

export enum InventoryTransactionType {
  IMPORT = 'import',
  EXPORT = 'export',
  SALE = 'sale',
  ADJUST = 'adjust',
  RETURN = 'return'
}

export enum RewardPointType {
  EARN = 'earn',
  REDEEM = 'redeem',
  EXPIRE = 'expire',
  ADJUST = 'adjust'
}

export enum NotificationType {
  ORDER = 'order',
  PROMO = 'promo',
  SYSTEM = 'system',
  REVIEW = 'review'
}

export enum AuthProvider {
  LOCAL = 'local',
  GOOGLE = 'google',
  FACEBOOK = 'facebook'
}
