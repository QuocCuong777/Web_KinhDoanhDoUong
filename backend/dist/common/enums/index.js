"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthProvider = exports.NotificationType = exports.RewardPointType = exports.InventoryTransactionType = exports.DiscountType = exports.PaymentStatus = exports.PaymentMethod = exports.OrderStatus = exports.RecordStatus = exports.Gender = void 0;
var Gender;
(function (Gender) {
    Gender["MALE"] = "male";
    Gender["FEMALE"] = "female";
    Gender["OTHER"] = "other";
})(Gender || (exports.Gender = Gender = {}));
var RecordStatus;
(function (RecordStatus) {
    RecordStatus["ACTIVE"] = "active";
    RecordStatus["INACTIVE"] = "inactive";
})(RecordStatus || (exports.RecordStatus = RecordStatus = {}));
var OrderStatus;
(function (OrderStatus) {
    OrderStatus["PENDING"] = "pending";
    OrderStatus["CONFIRMED"] = "confirmed";
    OrderStatus["PREPARING"] = "preparing";
    OrderStatus["SHIPPING"] = "shipping";
    OrderStatus["COMPLETED"] = "completed";
    OrderStatus["CANCELLED"] = "cancelled";
})(OrderStatus || (exports.OrderStatus = OrderStatus = {}));
var PaymentMethod;
(function (PaymentMethod) {
    PaymentMethod["COD"] = "cod";
    PaymentMethod["MOMO"] = "momo";
    PaymentMethod["VNPAY"] = "vnpay";
    PaymentMethod["BANK_TRANSFER"] = "bank_transfer";
})(PaymentMethod || (exports.PaymentMethod = PaymentMethod = {}));
var PaymentStatus;
(function (PaymentStatus) {
    PaymentStatus["PENDING"] = "pending";
    PaymentStatus["PAID"] = "paid";
    PaymentStatus["FAILED"] = "failed";
    PaymentStatus["REFUNDED"] = "refunded";
})(PaymentStatus || (exports.PaymentStatus = PaymentStatus = {}));
var DiscountType;
(function (DiscountType) {
    DiscountType["PERCENT"] = "percent";
    DiscountType["FIXED"] = "fixed";
})(DiscountType || (exports.DiscountType = DiscountType = {}));
var InventoryTransactionType;
(function (InventoryTransactionType) {
    InventoryTransactionType["IMPORT"] = "import";
    InventoryTransactionType["EXPORT"] = "export";
    InventoryTransactionType["SALE"] = "sale";
    InventoryTransactionType["ADJUST"] = "adjust";
    InventoryTransactionType["RETURN"] = "return";
})(InventoryTransactionType || (exports.InventoryTransactionType = InventoryTransactionType = {}));
var RewardPointType;
(function (RewardPointType) {
    RewardPointType["EARN"] = "earn";
    RewardPointType["REDEEM"] = "redeem";
    RewardPointType["EXPIRE"] = "expire";
    RewardPointType["ADJUST"] = "adjust";
})(RewardPointType || (exports.RewardPointType = RewardPointType = {}));
var NotificationType;
(function (NotificationType) {
    NotificationType["ORDER"] = "order";
    NotificationType["PROMO"] = "promo";
    NotificationType["SYSTEM"] = "system";
    NotificationType["REVIEW"] = "review";
})(NotificationType || (exports.NotificationType = NotificationType = {}));
var AuthProvider;
(function (AuthProvider) {
    AuthProvider["LOCAL"] = "local";
    AuthProvider["GOOGLE"] = "google";
    AuthProvider["FACEBOOK"] = "facebook";
})(AuthProvider || (exports.AuthProvider = AuthProvider = {}));
