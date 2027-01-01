'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  Tag,
  CheckCircle2,
  X,
  Banknote,
  QrCode,
  Wallet,
  CreditCard,
  Loader2,
  Sparkles,
  Copy,
  Check,
  Clock,
  AlertTriangle
} from 'lucide-react';
import Header from '@/components/Header';
import { useCart, useToast } from '@/components/Providers';
import { getToken } from '@/lib/auth';
import { clearCart, createGuestOrder, createOrder, getAddresses, getCart, getProfile, validateCoupon } from '@/lib/api';
import {
  clearGuestCart,
  getGuestCart,
  guestCartToOrderItems
} from '@/lib/guest-cart';
import type { Address, Cart, CouponValidationResult, OrderDetail } from '@/lib/types';
import { formatPrice } from '@/lib/format';

const SHIPPING_FEE = 15000;
const QR_TIMEOUT_SECONDS = 15 * 60; // 15 phút

export default function CheckoutPage() {
  const router = useRouter();
  const { refreshCartCount } = useCart();
  const { toast } = useToast();
  const [cart, setCart] = useState<Cart | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState<number | ''>('');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [note, setNote] = useState('');
  const [shipReceiverName, setShipReceiverName] = useState('');
  const [shipPhone, setShipPhone] = useState('');
  const [shipProvince, setShipProvince] = useState('Ho Chi Minh');
  const [shipDistrict, setShipDistrict] = useState('');
  const [shipWard, setShipWard] = useState('');
  const [shipStreet, setShipStreet] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrOrder, setQrOrder] = useState<OrderDetail | null>(null);
  const [qrCountdown, setQrCountdown] = useState(QR_TIMEOUT_SECONDS);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);
  const [copied, setCopied] = useState(false);

  // Cleanup countdown timer on unmount
  useEffect(() => {
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  useEffect(() => {
    const token = getToken();

    if (token) {
      Promise.all([getCart(token), getAddresses(token), getProfile(token)])
        .then(([cartData, addressData, profileData]) => {
          if (!cartData.items.length) {
            router.push('/cart');
            return;
          }
          setCart(cartData);
          setIsGuest(false);
          setAddresses(addressData);
          const defaultAddr = addressData.find((a) => a.isDefault) ?? addressData[0];
          if (defaultAddr) {
            setAddressId(defaultAddr.addressId);
            setShipReceiverName(defaultAddr.receiverName);
            setShipPhone(defaultAddr.phone);
            setShipProvince(defaultAddr.province);
            setShipDistrict(defaultAddr.district);
            setShipWard(defaultAddr.ward);
            setShipStreet(defaultAddr.street);
          } else {
            setShipReceiverName(profileData.fullName || '');
            setShipPhone(profileData.phone || '');
          }
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu'))
        .finally(() => setLoading(false));
      return;
    }

    const guestCart = getGuestCart();
    if (!guestCart.items.length) {
      router.push('/cart');
      return;
    }
    setCart(guestCart);
    setIsGuest(true);
    setPaymentMethod('bank_transfer');
    setLoading(false);
  }, [router]);

  function onAddressChange(id: number) {
    setAddressId(id);
    const addr = addresses.find((a) => a.addressId === id);
    if (addr) {
      setShipReceiverName(addr.receiverName);
      setShipPhone(addr.phone);
      setShipProvince(addr.province);
      setShipDistrict(addr.district);
      setShipWard(addr.ward);
      setShipStreet(addr.street);
    }
  }

  function handleGetLocation() {
    if (!navigator.geolocation) {
      toast('Trình duyệt của bạn không hỗ trợ định vị GPS.', 'error');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(`/api/geocode?lat=${latitude}&lon=${longitude}`);
          const data = await res.json();
          if (data && data.address) {
            const addr = data.address;
            const province = addr.city || addr.state || addr.province || '';
            const district = addr.suburb || addr.county || addr.city_district || addr.district || '';
            const ward = addr.quarter || addr.village || addr.neighbourhood || addr.residential || '';
            const street = [addr.house_number, addr.road].filter(Boolean).join(' ');

            setShipProvince(province);
            setShipDistrict(district);
            setShipWard(ward);
            setShipStreet(street);
            toast('Đã tự động điền địa chỉ theo vị trí GPS!', 'success');
          }
        } catch {
          toast('Không thể dịch tọa độ sang địa chỉ. Vui lòng thử lại.', 'error');
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        toast('Không lấy được vị trí GPS: ' + err.message, 'error');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  async function handleApplyCoupon() {
    const token = getToken();
    if (!token || !cart) return;
    if (!couponCode.trim()) {
      setCouponError('Vui lòng nhập mã giảm giá');
      return;
    }
    setValidatingCoupon(true);
    setCouponError('');
    try {
      const result = await validateCoupon(token, couponCode.trim(), cart.subtotal);
      setAppliedCoupon(result);
      toast(result.message, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      const msg = err instanceof Error ? err.message : 'Mã giảm giá không hợp lệ';
      setCouponError(msg);
      toast(msg, 'error');
    } finally {
      setValidatingCoupon(false);
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError('');
  }

  const shippingFee = appliedCoupon ? appliedCoupon.shippingFee : SHIPPING_FEE;
  const estimatedDiscount = appliedCoupon ? appliedCoupon.discount : 0;
  const estimatedTotal = Math.max(0, (cart?.subtotal ?? 0) - estimatedDiscount + shippingFee);
  const estimatedPoints = isGuest ? 0 : Math.floor(estimatedTotal / 10000);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (isGuest && cart) {
        if (paymentMethod === 'cod') {
          const msg = 'Khách vãng lai bắt buộc thanh toán trước (Chuyển khoản QR, MoMo hoặc VNPay).';
          setError(msg);
          toast(msg, 'error');
          setSubmitting(false);
          return;
        }
        const order = await createGuestOrder({
          items: guestCartToOrderItems(cart),
          paymentMethod,
          note: note || undefined,
          shipReceiverName,
          shipPhone,
          shipProvince,
          shipDistrict,
          shipWard,
          shipStreet
        });
        localStorage.setItem('guestOrderConfirmation', JSON.stringify(order));
        
        if (order.checkoutUrl) {
          window.location.href = order.checkoutUrl;
        } else if (order.bankTransferInfo) {
          setQrOrder(order);
          setQrCountdown(QR_TIMEOUT_SECONDS);
          setShowQRModal(true);
        } else {
          clearGuestCart();
          await refreshCartCount();
          toast('Đặt hàng thành công!', 'success');
          router.push('/orders/confirm');
        }
        return;
      }

      const token = getToken();
      if (!token || !cart) return;

      const order = await createOrder(token, {
        addressId: addressId || undefined,
        couponCode: appliedCoupon?.code || (couponCode.trim() || undefined),
        paymentMethod,
        note: note || undefined,
        shipReceiverName,
        shipPhone,
        shipProvince,
        shipDistrict,
        shipWard,
        shipStreet
      });

      if (order.checkoutUrl) {
        window.location.href = order.checkoutUrl;
      } else if (order.bankTransferInfo) {
        setQrOrder(order);
        setQrCountdown(QR_TIMEOUT_SECONDS);
        setShowQRModal(true);
      } else {
        await clearCart(token).catch(() => {});
        await refreshCartCount();
        toast('Đặt hàng thành công!', 'success');
        router.push(`/orders/${order.orderId}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đặt hàng thất bại');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-8 text-[#2e211b] sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h1 className="text-3xl font-bold text-[#2e211b]">Thanh toán</h1>

            {isGuest ? (
              <p className="mt-3 rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-sm text-[#6b5e55]">
                Đặt hàng khách vãng lai — không tích điểm.{' '}
                <Link href="/login" className="text-[#d97745] hover:underline">
                  Đăng nhập
                </Link>{' '}
                để nhận điểm thưởng.
              </p>
            ) : (
              estimatedPoints > 0 && (
                <p className="mt-3 rounded-xl border border-[#e9dccf] bg-[#f8f5f0] px-4 py-3 text-sm text-[#6f4e37]">
                  Khách hàng thân thiết: bạn sẽ được tích khoảng{' '}
                  <strong>{estimatedPoints} điểm</strong> sau khi đặt hàng (1 điểm / 10.000đ).
                </p>
              )
            )}

            {loading && <p className="mt-6 text-[#6b5e55]">Đang tải...</p>}

            {!loading && (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5 rounded-[28px] border border-[#e9dccf] bg-[rgba(255,252,248,0.96)] p-6 shadow-[0_16px_50px_rgba(111,78,55,0.08)]">
                {!isGuest && addresses.length > 0 && (
                  <div>
                    <label className="mb-2 block text-sm text-[#6b5e55]">Địa chỉ đã lưu</label>
                    <select
                      value={addressId}
                      onChange={(e) => onAddressChange(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]"
                    >
                      {addresses.map((a) => (
                        <option key={a.addressId} value={a.addressId}>
                          {a.receiverName} — {a.street}, {a.ward}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-between border-b border-[#e9dccf] pb-3">
                  <h3 className="text-lg font-bold text-[#2e211b]">Thông tin giao hàng</h3>
                  <button
                    type="button"
                    onClick={handleGetLocation}
                    disabled={locating}
                    className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-100 disabled:opacity-50"
                  >
                    {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
                    {locating ? 'Đang định vị...' : 'Dùng vị trí của tôi'}
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    placeholder="Người nhận"
                    value={shipReceiverName}
                    onChange={(e) => setShipReceiverName(e.target.value)}
                    className="rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]"
                    required
                  />
                  <input
                    placeholder="Số điện thoại"
                    value={shipPhone}
                    onChange={(e) => setShipPhone(e.target.value)}
                    className="rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]"
                    required
                  />
                </div>
                <input
                  placeholder="Tỉnh/Thành phố"
                  value={shipProvince}
                  onChange={(e) => setShipProvince(e.target.value)}
                  className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]"
                  required
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    placeholder="Quận/Huyện"
                    value={shipDistrict}
                    onChange={(e) => setShipDistrict(e.target.value)}
                    className="rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]"
                    required
                  />
                  <input
                    placeholder="Phường/Xã"
                    value={shipWard}
                    onChange={(e) => setShipWard(e.target.value)}
                    className="rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]"
                    required
                  />
                </div>
                <input
                  placeholder="Số nhà, tên đường"
                  value={shipStreet}
                  onChange={(e) => setShipStreet(e.target.value)}
                  className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]"
                  required
                />

                {!isGuest && (
                  <div className="space-y-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
                      <Tag className="h-3.5 w-3.5 text-[#d97745]" />
                      Mã giảm giá
                    </label>
                    <div className="flex gap-2">
                      <input
                        placeholder="Nhập mã (VD: WELCOME10, FREESHIP)"
                        value={couponCode}
                        onChange={(e) => {
                          setCouponCode(e.target.value.toUpperCase());
                          if (appliedCoupon) setAppliedCoupon(null);
                          if (couponError) setCouponError('');
                        }}
                        className="flex-1 rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-sm font-medium uppercase text-[#2e211b] outline-none transition focus:border-[#d97745]"
                      />
                      {appliedCoupon ? (
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-600 transition hover:bg-rose-100"
                        >
                          <X className="h-4 w-4" />
                          Bỏ mã
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          disabled={validatingCoupon || !couponCode.trim()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#6f4e37] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#c08a4b] disabled:opacity-50"
                        >
                          {validatingCoupon && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Áp dụng
                        </button>
                      )}
                    </div>
                    {appliedCoupon && (
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        {appliedCoupon.message}
                      </p>
                    )}
                    {couponError && <p className="text-xs font-medium text-rose-600">{couponError}</p>}
                  </div>
                )}

                <div>
                  <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
                    Phương thức thanh toán
                  </label>
                  {isGuest && (
                    <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                      Khách vãng lai bắt buộc thanh toán trước (Chuyển khoản QR, MoMo hoặc VNPay).{' '}
                      <Link href="/login" className="font-bold underline">
                        Đăng nhập
                      </Link>{' '}
                      nếu muốn thanh toán tiền mặt (COD).
                    </p>
                  )}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {[
                      { id: 'cod', label: 'Tiền mặt (COD)', desc: 'Thanh toán khi nhận hàng', Icon: Banknote },
                      { id: 'bank_transfer', label: 'Chuyển khoản QR', desc: 'VietQR nhanh qua app ngân hàng', Icon: QrCode },
                      { id: 'momo', label: 'Ví MoMo', desc: 'Thanh toán qua cổng MoMo', Icon: Wallet },
                      { id: 'vnpay', label: 'VNPay', desc: 'Thẻ ATM / QR VNPay', Icon: CreditCard }
                    ].map(({ id, label, desc, Icon }) => {
                      const disabledForGuest = isGuest && id === 'cod';
                      const active = paymentMethod === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={disabledForGuest}
                          onClick={() => !disabledForGuest && setPaymentMethod(id)}
                          className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                            disabledForGuest
                              ? 'cursor-not-allowed border-[#e9dccf] bg-[#f8f5f0] opacity-55'
                              : active
                                ? 'border-[#d97745] bg-[#fdf6ef] ring-2 ring-[#d97745]/20'
                                : 'border-[#e9dccf] bg-[#fffcf8] hover:border-[#c08a4b]'
                          }`}
                        >
                          <div
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              disabledForGuest
                                ? 'bg-[#e9dccf] text-[#8c7a6b]'
                                : active
                                  ? 'bg-[#d97745] text-white'
                                  : 'bg-[#f4ece3] text-[#6f4e37]'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#2e211b]">{label}</p>
                            <p className="text-xs text-[#8c7a6b]">
                              {disabledForGuest ? 'Chỉ áp dụng cho thành viên đã đăng nhập' : desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <textarea
                  placeholder="Ghi chú đơn hàng"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]"
                  rows={3}
                />

                {error && <p className="text-sm text-red-500">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#6f4e37] py-3 font-semibold text-[#fffcf8] hover:bg-[#c08a4b] disabled:opacity-60"
                >
                  {submitting ? 'Đang đặt hàng...' : 'Đặt hàng'}
                </button>
              </form>
            )}
          </div>

          <div className="h-fit rounded-[28px] border border-[#e9dccf] bg-[#fffcf8] p-6 shadow-[0_16px_50px_rgba(111,78,55,0.08)]">
            <h2 className="text-xl font-semibold text-[#2e211b]">Tóm tắt đơn</h2>
            {cart && (
              <div className="mt-4 space-y-3 text-sm">
                {cart.items.map((item) => (
                  <div
                    key={item.localId ?? item.cartItemId}
                    className="flex justify-between text-[#6b5e55]"
                  >
                    <span>
                      {item.productName} x{item.quantity}
                    </span>
                    <span>{formatPrice(item.lineTotal)}</span>
                  </div>
                ))}
                <div className="border-t border-[#e9dccf] pt-3 space-y-2">
                  <div className="flex justify-between">
                    <span>Tạm tính</span>
                    <span>{formatPrice(cart.subtotal)}</span>
                  </div>
                  {!isGuest && (
                    <div className="flex justify-between">
                      <span>Giảm giá (ước tính)</span>
                      <span>-{formatPrice(estimatedDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Phí giao hàng</span>
                    <span>{formatPrice(shippingFee)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-[#d97745]">
                    <span>Tổng</span>
                    <span>{formatPrice(estimatedTotal)}</span>
                  </div>
                  {!isGuest && estimatedPoints > 0 && (
                    <div className="flex justify-between text-[#c08a4b]">
                      <span>Điểm thưởng dự kiến</span>
                      <span>+{estimatedPoints} điểm</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {showQRModal && qrOrder && (
        <QRPaymentModal
          order={qrOrder}
          countdown={qrCountdown}
          copied={copied}
          onCopy={handleCopyTransferContent}
          onClose={handleCloseQRModal}
          onStart={startCountdown}
        />
      )}
    </>
  );

  function startCountdown() {
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = setInterval(() => {
      setQrCountdown((prev) => {
        if (prev <= 1) {
          if (countdownRef.current) clearInterval(countdownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function handleCopyTransferContent(text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  async function handleCloseQRModal() {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setShowQRModal(false);
    if (qrOrder) {
      if (isGuest) {
        clearGuestCart();
        await refreshCartCount();
        router.push('/orders/confirm');
      } else {
        const token = getToken();
        if (token) await clearCart(token).catch(() => {});
        await refreshCartCount();
        router.push(`/orders/${qrOrder.orderId}`);
      }
    }
  }
}

/* ─── QR Modal Component ─── */
function QRPaymentModal({
  order,
  countdown,
  copied,
  onCopy,
  onClose,
  onStart
}: {
  order: OrderDetail;
  countdown: number;
  copied: boolean;
  onCopy: (text: string) => void;
  onClose: () => void;
  onStart: () => void;
}) {
  const info = order.bankTransferInfo!;
  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;

  useEffect(() => {
    onStart();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
      <div className="relative w-full max-w-md rounded-[28px] border border-[#e9dccf] bg-[#fffcf8] p-6 shadow-[0_24px_60px_rgba(111,78,55,0.15)] animate-in">
        {/* Header */}
        <div className="mb-5 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
            <svg className="h-7 w-7 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-[#2e211b]">Quét mã QR để thanh toán</h2>
          <p className="mt-1 text-sm text-[#6b5e55]">Mở app ngân hàng và quét mã bên dưới</p>
        </div>

        {/* Countdown */}
        <div className="mb-4 flex items-center justify-center gap-2">
          <svg className="h-4 w-4 text-[#d97745]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className={`text-sm font-semibold ${countdown < 60 ? 'text-red-500' : 'text-[#d97745]'}`}>
            {countdown === 0 ? 'Hết thời gian' : `Còn lại ${minutes}:${seconds.toString().padStart(2, '0')}`}
          </span>
        </div>

        {/* QR Code */}
        <div className="mx-auto mb-4 flex justify-center">
          <div className="rounded-2xl border-2 border-[#e9dccf] bg-white p-3 shadow-sm">
            <img
              src={info.qrDataUrl}
              alt="QR Code chuyển khoản"
              className="h-56 w-56 object-contain"
              crossOrigin="anonymous"
            />
          </div>
        </div>

        {/* Bank Info */}
        <div className="mb-4 space-y-2 rounded-2xl border border-[#e9dccf] bg-[#f8f5f0] p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-[#6b5e55]">Ngân hàng</span>
            <span className="font-semibold text-[#2e211b]">{info.bankName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6b5e55]">Chủ tài khoản</span>
            <span className="font-semibold text-[#2e211b]">{info.accountName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6b5e55]">Số tài khoản</span>
            <span className="font-semibold text-[#2e211b]">{info.accountNo}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6b5e55]">Số tiền</span>
            <span className="font-bold text-[#d97745]">{info.amount.toLocaleString('vi-VN')}đ</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#6b5e55]">Nội dung CK</span>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#2e211b]">{info.transferContent}</span>
              <button
                type="button"
                onClick={() => onCopy(info.transferContent)}
                className="rounded-lg bg-[#6f4e37]/10 px-2 py-1 text-xs font-medium text-[#6f4e37] hover:bg-[#6f4e37]/20 transition-colors"
              >
                {copied ? '✓ Đã sao chép' : 'Sao chép'}
              </button>
            </div>
          </div>
        </div>

        {/* Warning */}
        <p className="mb-4 text-center text-xs text-[#6b5e55]">
          ⚠️ Vui lòng nhập <strong>đúng nội dung chuyển khoản</strong> để đơn hàng được xử lý nhanh chóng.
        </p>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full bg-[#6f4e37] py-3 font-semibold text-white hover:bg-[#c08a4b] transition-colors"
          >
            Tôi đã chuyển khoản
          </button>
        </div>
      </div>

      <style jsx>{`
        .animate-in {
          animation: modalIn 0.3s ease-out;
        }
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  );
}
