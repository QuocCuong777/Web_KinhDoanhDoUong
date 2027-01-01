import type {
  Address,
  AiChatResponse,
  AuthResponse,
  Banner,
  Cart,
  Category,
  CouponValidationResult,
  Order,
  OrderDetail,
  ProductDetail,
  ProductSummary
} from '@/lib/types';
import { getToken } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

function parseError(err: unknown): string {
  if (typeof err === 'object' && err && 'message' in err) {
    const msg = (err as { message: string | string[] }).message;
    return Array.isArray(msg) ? msg.join(', ') : msg;
  }
  return 'Yêu cầu thất bại';
}

async function fetchApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers
    },
    cache: 'no-store'
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(parseError(err));
  }

  return res.json();
}

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export function getCategories() {
  return fetchApi<Category[]>('/categories');
}

export function getBanners() {
  return fetchApi<Banner[]>('/banners');
}

export interface ProductListResponse {
  items: ProductSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export function getProducts(categoryId?: number, search?: string, sort?: string, page?: number) {
  const params = new URLSearchParams();
  if (categoryId) params.set('categoryId', String(categoryId));
  if (search) params.set('search', search);
  if (sort) params.set('sort', sort);
  if (page && page > 1) params.set('page', String(page));
  const query = params.toString() ? `?${params.toString()}` : '';
  return fetchApi<ProductListResponse>(`/products${query}`);
}

export function getProductBySlug(slug: string) {
  return fetchApi<ProductDetail>(`/products/slug/${slug}`);
}

export function login(email: string, password: string) {
  return fetchApi<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

export function register(fullName: string, email: string, password: string, phone?: string) {
  return fetchApi<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName, email, password, phone })
  });
}

export function loginWithGoogle(idToken: string) {
  return fetchApi<AuthResponse>('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken })
  });
}

export function loginWithFacebook(accessToken: string) {
  return fetchApi<AuthResponse>('/auth/facebook', {
    method: 'POST',
    body: JSON.stringify({ accessToken })
  });
}

export function getCart(token: string) {
  return fetchApi<Cart>('/cart', { headers: authHeaders(token) });
}

export function addToCart(
  token: string,
  body: {
    variantId: number;
    quantity?: number;
    sugarLevel?: string;
    iceLevel?: string;
    note?: string;
    toppings?: { toppingId: number; quantity?: number }[];
  }
) {
  return fetchApi<Cart>('/cart/items', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(body)
  });
}

export function updateCartItem(
  token: string,
  cartItemId: number,
  body: { quantity?: number }
) {
  return fetchApi<Cart>(`/cart/items/${cartItemId}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(body)
  });
}

export function clearCart(token: string) {
  return fetchApi<Cart>('/cart', {
    method: 'DELETE',
    headers: authHeaders(token)
  });
}

export function removeCartItem(token: string, cartItemId: number) {
  return fetchApi<Cart>(`/cart/items/${cartItemId}`, {
    method: 'DELETE',
    headers: authHeaders(token)
  });
}

export function getAddresses(token: string) {
  return fetchApi<Address[]>('/addresses', { headers: authHeaders(token) });
}

export function createAddress(token: string, body: { receiverName: string; phone: string; province: string; district: string; ward: string; street: string; isDefault?: boolean }) {
  return fetchApi<Address>('/addresses', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(body)
  });
}

export function updateAddress(token: string, addressId: number, body: { receiverName: string; phone: string; province: string; district: string; ward: string; street: string; isDefault?: boolean }) {
  return fetchApi<Address>(`/addresses/${addressId}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(body)
  });
}

export function setDefaultAddress(token: string, addressId: number) {
  return fetchApi<Address>(`/addresses/${addressId}/default`, {
    method: 'PATCH',
    headers: authHeaders(token)
  });
}

export function deleteAddress(token: string, addressId: number) {
  return fetchApi<{ message: string }>(`/addresses/${addressId}`, {
    method: 'DELETE',
    headers: authHeaders(token)
  });
}

export function createGuestOrder(
  body: {
    items: {
      variantId: number;
      quantity?: number;
      sugarLevel?: string;
      iceLevel?: string;
      note?: string;
      toppings?: { toppingId: number; quantity?: number }[];
    }[];
    paymentMethod: string;
    note?: string;
    shipReceiverName: string;
    shipPhone: string;
    shipProvince: string;
    shipDistrict: string;
    shipWard: string;
    shipStreet: string;
    guestEmail?: string;
  }
) {
  return fetchApi<OrderDetail>('/orders/guest', {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

export function lookupGuestOrder(orderCode: string, phone: string) {
  const token = getToken();
  if (!token) {
    throw new Error('Vui lòng đăng nhập để tra cứu đơn hàng');
  }

  const params = new URLSearchParams({ orderCode, phone });
  return fetchApi<OrderDetail>(`/orders/guest/lookup?${params.toString()}`, {
    headers: authHeaders(token)
  });
}

export function createOrder(
  token: string,
  body: {
    addressId?: number;
    couponCode?: string;
    paymentMethod: string;
    note?: string;
    shipReceiverName?: string;
    shipPhone?: string;
    shipProvince?: string;
    shipDistrict?: string;
    shipWard?: string;
    shipStreet?: string;
  }
) {
  return fetchApi<OrderDetail>('/orders', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(body)
  });
}

export function validateCoupon(token: string, code: string, subtotal: number) {
  return fetchApi<CouponValidationResult>('/orders/validate-coupon', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ code, subtotal })
  });
}

export function forgotPassword(email: string) {
  return fetchApi<{ message: string }>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email })
  });
}

export function askAiBarista(
  message: string,
  history: { role: 'user' | 'assistant'; content: string }[]
) {
  return fetchApi<AiChatResponse>('/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ message, history })
  });
}

export function getOrders(token: string) {
  return fetchApi<Order[]>('/orders', { headers: authHeaders(token) });
}

export function getOrder(token: string, orderId: number) {
  return fetchApi<OrderDetail>(`/orders/${orderId}`, { headers: authHeaders(token) });
}

export function cancelOrder(token: string, orderId: number) {
  return fetchApi<{ message: string; orderId: number }>(`/orders/${orderId}/cancel`, {
    method: 'POST',
    headers: authHeaders(token)
  });
}

export function getProductReviews(productId: number) {
  return fetchApi<{ averageRating: number; totalReviews: number; items: Array<{ reviewId: number; rating: number; comment: string | null; reply: string | null; createdAt: string; user: { userId: number; fullName: string; avatar: string | null } }> }>(`/reviews/product/${productId}`);
}

export function createReview(token: string, body: { productId: number; rating: number; comment?: string }) {
  return fetchApi<{ reviewId: number }>(`/reviews`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(body)
  });
}

export function getMyFavorites(token: string) {
  return fetchApi<Array<{ favoriteId: number; productId: number; name: string; slug: string; thumbnail: string | null; description: string | null }>>('/favorites', { headers: authHeaders(token) });
}

export function toggleFavorite(token: string, productId: number) {
  return fetchApi<{ isFavorite: boolean; message: string }>(`/favorites/product/${productId}`, {
    method: 'POST',
    headers: authHeaders(token)
  });
}

export function getProfile(token: string) {
  return fetchApi<any>('/auth/profile', { headers: authHeaders(token) });
}

export function updateProfile(token: string, body: { fullName?: string; phone?: string; gender?: string; birthday?: string }) {
  return fetchApi<any>('/auth/profile', {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(body)
  });
}

export function changePassword(token: string, body: { currentPassword: string; newPassword: string }) {
  return fetchApi<{ message: string }>('/auth/change-password', {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(body)
  });
}

export function getAdminStats(token: string) {
  return fetchApi<any>('/admin/stats', { headers: authHeaders(token) });
}

export function getAdminOrders(token: string) {
  return fetchApi<any[]>('/admin/orders', { headers: authHeaders(token) });
}

export function getAdminProducts(token: string) {
  return fetchApi<any[]>('/admin/products', { headers: authHeaders(token) });
}
