'use client';

import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatImageUrl } from '@/lib/format';

// Types
type Category = { categoryId: number; categoryName: string; description: string | null; status?: string; productCount?: number };
type ProductVariant = { variantId?: number; size: string; price: number; sku?: string; status?: string };
type Product = {
  productId: number;
  categoryId: number;
  categoryName: string | null;
  name: string;
  slug: string;
  description: string | null;
  thumbnail: string | null;
  minPrice: number;
  status: string;
  variants?: ProductVariant[];
  toppingIds?: number[];
  toppings?: string[];
};
type Topping = { toppingId: number; name: string; price: number; image: string | null; status: string };
type Order = {
  orderId: number;
  orderCode: string;
  total: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  orderStatus: string;
  paymentMethod: string;
  createdAt: string;
  customerName: string;
  shipReceiverName: string;
  shipPhone: string;
  storeName?: string;
  isGuest: boolean;
};
type OrderDetailItem = {
  orderItemId: number;
  productName: string;
  size: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  sugarLevel: string | null;
  iceLevel: string | null;
  note: string | null;
  toppings: { name: string; quantity: number; price: number }[];
};
type OrderDetail = Order & {
  note: string | null;
  customer: { fullName: string; email: string; phone: string };
  shipping: { receiverName: string; phone: string; street: string; ward: string; district: string; province: string };
  store: { storeId: number; storeName: string } | null;
  coupon: { code: string; discountValue: number } | null;
  items: OrderDetailItem[];
  history: { status: string; note: string | null; createdAt: string }[];
};
type UserItem = {
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  roleId: number;
  roleName: string;
  totalPoint: number;
  status: string;
  createdAt: string;
  orderCount: number;
};
type RoleItem = { roleId: number; roleName: string; description: string };
type CouponItem = {
  couponId: number;
  code: string;
  discountType: 'percentage' | 'fixed_amount';
  discountValue: number;
  minOrder: number;
  maxDiscount: number | null;
  quantity: number;
  startDate: string;
  endDate: string;
  status: string;
};
type InventoryItem = {
  inventoryId: number;
  variantId: number;
  productName: string;
  size: string;
  sku: string;
  price: number;
  quantity: number;
  minQuantity: number;
  updatedAt: string;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
};
type BannerItem = {
  bannerId: number;
  image: string;
  title: string | null;
  link: string | null;
  sortOrder: number;
  status: string;
};
type ReviewItem = {
  reviewId: number;
  productName: string;
  userName: string;
  rating: number;
  comment: string | null;
  reply: string | null;
  replyAt: string | null;
  createdAt: string;
};
type StoreItem = {
  storeId: number;
  storeName: string;
  phone: string;
  address: string;
  latitude: string;
  longitude: string;
  status: string;
};

type StatsData = {
  totalOrders: number;
  totalProducts: number;
  totalUsers: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
  todayRevenue: number;
  topProducts: { productName: string; totalSold: number; totalRevenue: number }[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const orderStatuses = [
  ['pending', 'Chờ xác nhận', 'bg-amber-100 text-amber-800 border-amber-300'],
  ['confirmed', 'Đã xác nhận', 'bg-blue-100 text-blue-800 border-blue-300'],
  ['preparing', 'Đang pha chế', 'bg-purple-100 text-purple-800 border-purple-300'],
  ['shipping', 'Đang giao hàng', 'bg-cyan-100 text-cyan-800 border-cyan-300'],
  ['completed', 'Hoàn thành', 'bg-emerald-100 text-emerald-800 border-emerald-300'],
  ['cancelled', 'Đã hủy', 'bg-rose-100 text-rose-800 border-rose-300']
] as const;

async function responseData<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Thao tác thất bại');
  }
  return data;
}

export default function AdminPage() {
  const router = useRouter();
  const [section, setSection] = useState('dashboard');
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Data states
  const [stats, setStats] = useState<StatsData | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderFilterStatus, setOrderFilterStatus] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<OrderDetail | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [productForm, setProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [toppings, setToppings] = useState<Topping[]>([]);
  const [toppingForm, setToppingForm] = useState(false);
  const [editingTopping, setEditingTopping] = useState<Topping | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryForm, setCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [users, setUsers] = useState<UserItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [userSearch, setUserSearch] = useState('');

  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [couponForm, setCouponForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null);

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [inventoryModal, setInventoryModal] = useState<InventoryItem | null>(null);

  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [bannerForm, setBannerForm] = useState(false);
  const [editingBanner, setEditingBanner] = useState<BannerItem | null>(null);

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewModal, setReviewModal] = useState<ReviewItem | null>(null);

  const [stores, setStores] = useState<StoreItem[]>([]);
  const [storeForm, setStoreForm] = useState(false);
  const [editingStore, setEditingStore] = useState<StoreItem | null>(null);

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') || '' : '';
    return responseData<T>(
      await fetch(`${API_URL}${path}`, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...init?.headers
        }
      })
    );
  }

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      if (section === 'dashboard') {
        const data = await request<StatsData>('/admin/stats');
        setStats(data);
      } else if (section === 'orders') {
        let path = '/admin/orders?';
        if (orderFilterStatus) path += `status=${orderFilterStatus}&`;
        if (orderSearch) path += `search=${encodeURIComponent(orderSearch)}&`;
        const data = await request<Order[]>(path);
        setOrders(data || []);
      } else if (section === 'products') {
        const [prodData, catData, topData] = await Promise.all([
          request<Product[]>('/admin/products'),
          request<Category[]>('/admin/categories'),
          request<Topping[]>('/admin/toppings')
        ]);
        setProducts(prodData || []);
        setCategories(catData || []);
        setToppings(topData || []);
      } else if (section === 'toppings') {
        const data = await request<Topping[]>('/admin/toppings');
        setToppings(data || []);
      } else if (section === 'categories') {
        const data = await request<Category[]>('/admin/categories');
        setCategories(data || []);
      } else if (section === 'users') {
        let path = '/admin/users?';
        if (userSearch) path += `search=${encodeURIComponent(userSearch)}`;
        const data = await request<{ users: UserItem[]; roles: RoleItem[] }>(path);
        setUsers(data.users || []);
        setRoles(data.roles || []);
      } else if (section === 'coupons') {
        const data = await request<CouponItem[]>('/admin/coupons');
        setCoupons(data || []);
      } else if (section === 'inventory') {
        const data = await request<InventoryItem[]>('/admin/inventory');
        setInventory(data || []);
      } else if (section === 'banners') {
        const data = await request<BannerItem[]>('/admin/banners');
        setBanners(data || []);
      } else if (section === 'reviews') {
        const data = await request<ReviewItem[]>('/admin/reviews');
        setReviews(data || []);
      } else if (section === 'stores') {
        const data = await request<StoreItem[]>('/admin/stores');
        setStores(data || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    const rawUser = localStorage.getItem('user');
    if (!token || !rawUser) {
      router.replace('/login');
      return;
    }
    try {
      const parsed = JSON.parse(rawUser);
      if (parsed.role !== 'admin' && parsed.role !== 'staff') {
        router.replace('/');
        return;
      }
      setReady(true);
    } catch {
      setError('Dữ liệu xác thực không hợp lệ');
    }
  }, [router]);

  useEffect(() => {
    if (ready) {
      void loadData();
    }
  }, [ready, section, orderFilterStatus]);

  // Handlers
  const handleToast = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 4000);
  };

  // Orders
  async function changeOrderStatus(orderId: number, status: string, note?: string) {
    try {
      await request(`/admin/orders/${orderId}/status?status=${status}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note })
      });
      handleToast(`Đã cập nhật trạng thái đơn #${orderId}`);
      if (selectedOrderDetail && selectedOrderDetail.orderId === orderId) {
        const detail = await request<OrderDetail>(`/admin/orders/${orderId}`);
        setSelectedOrderDetail(detail);
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi cập nhật trạng thái');
    }
  }

  async function openOrderDetail(orderId: number) {
    try {
      const detail = await request<OrderDetail>(`/admin/orders/${orderId}`);
      setSelectedOrderDetail(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lấy chi tiết đơn');
    }
  }

  // Products
  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const productId = fd.get('productId') ? Number(fd.get('productId')) : undefined;

    const sizes = fd.getAll('size[]') as string[];
    const prices = fd.getAll('price[]') as string[];
    const skus = fd.getAll('sku[]') as string[];

    const variants = sizes.map((size, idx) => ({
      size,
      price: Number(prices[idx] || 0),
      sku: skus[idx] || `${fd.get('slug')}-${size}`
    }));

    const toppingIds = fd.getAll('toppingIds').map(Number);

    const body = {
      productId,
      categoryId: Number(fd.get('categoryId')),
      name: String(fd.get('name')),
      slug: String(fd.get('slug')),
      description: String(fd.get('description') || ''),
      thumbnail: String(fd.get('thumbnail') || ''),
      variants,
      toppingIds
    };

    try {
      await request('/admin/products', { method: 'POST', body: JSON.stringify(body) });
      handleToast(productId ? 'Đã cập nhật sản phẩm' : 'Đã thêm sản phẩm mới');
      setProductForm(false);
      setEditingProduct(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu sản phẩm');
    }
  }

  async function toggleProduct(id: number) {
    try {
      await request(`/admin/products/${id}/toggle`, { method: 'PATCH' });
      handleToast('Đã đổi trạng thái sản phẩm');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi đổi trạng thái');
    }
  }

  // Toppings
  async function saveTopping(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const body = {
      toppingId: fd.get('toppingId') ? Number(fd.get('toppingId')) : undefined,
      name: String(fd.get('name')),
      price: Number(fd.get('price')),
      image: String(fd.get('image') || '')
    };
    try {
      await request('/admin/toppings', { method: 'POST', body: JSON.stringify(body) });
      handleToast('Đã lưu Topping');
      setToppingForm(false);
      setEditingTopping(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu Topping');
    }
  }

  async function toggleTopping(id: number) {
    try {
      await request(`/admin/toppings/${id}/toggle`, { method: 'PATCH' });
      handleToast('Đã đổi trạng thái Topping');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi thao tác');
    }
  }

  // Categories
  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const body = {
      categoryId: fd.get('categoryId') ? Number(fd.get('categoryId')) : undefined,
      categoryName: String(fd.get('categoryName')),
      description: String(fd.get('description') || '')
    };
    try {
      await request('/admin/categories', { method: 'POST', body: JSON.stringify(body) });
      handleToast('Đã lưu danh mục');
      setCategoryForm(false);
      setEditingCategory(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu danh mục');
    }
  }

  async function toggleCategory(id: number) {
    try {
      await request(`/admin/categories/${id}/toggle`, { method: 'PATCH' });
      handleToast('Đã đổi trạng thái danh mục');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi thao tác');
    }
  }

  // Users
  async function updateUserRole(userId: number, roleId: number) {
    try {
      await request(`/admin/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ roleId }) });
      handleToast('Đã cập nhật quyền tài khoản');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi cập nhật quyền');
    }
  }

  async function toggleUserStatus(userId: number) {
    try {
      await request(`/admin/users/${userId}/toggle`, { method: 'PATCH' });
      handleToast('Đã đổi trạng thái tài khoản');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi thao tác');
    }
  }

  // Coupons
  async function saveCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const body = {
      couponId: fd.get('couponId') ? Number(fd.get('couponId')) : undefined,
      code: String(fd.get('code')).toUpperCase(),
      discountType: String(fd.get('discountType')),
      discountValue: Number(fd.get('discountValue')),
      minOrder: Number(fd.get('minOrder') || 0),
      maxDiscount: fd.get('maxDiscount') ? Number(fd.get('maxDiscount')) : null,
      quantity: Number(fd.get('quantity') || 100),
      startDate: String(fd.get('startDate')),
      endDate: String(fd.get('endDate'))
    };
    try {
      await request('/admin/coupons', { method: 'POST', body: JSON.stringify(body) });
      handleToast('Đã lưu mã giảm giá');
      setCouponForm(false);
      setEditingCoupon(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu mã giảm giá');
    }
  }

  async function toggleCoupon(id: number) {
    try {
      await request(`/admin/coupons/${id}/toggle`, { method: 'PATCH' });
      handleToast('Đã đổi trạng thái mã');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi thao tác');
    }
  }

  async function deleteCoupon(id: number) {
    if (!window.confirm('Bạn có chắc muốn xóa mã giảm giá này?')) return;
    try {
      await request(`/admin/coupons/${id}`, { method: 'DELETE' });
      handleToast('Đã xóa mã giảm giá');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi xóa mã');
    }
  }

  // Inventory
  async function updateInventorySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const body = {
      variantId: Number(fd.get('variantId')),
      quantity: Number(fd.get('quantity')),
      type: String(fd.get('type') || 'import'),
      note: String(fd.get('note') || '')
    };
    try {
      await request('/admin/inventory/update', { method: 'POST', body: JSON.stringify(body) });
      handleToast('Đã cập nhật kho hàng');
      setInventoryModal(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi nhập kho');
    }
  }

  // Banners
  async function saveBanner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const body = {
      bannerId: fd.get('bannerId') ? Number(fd.get('bannerId')) : undefined,
      image: String(fd.get('image')),
      title: String(fd.get('title') || ''),
      link: String(fd.get('link') || ''),
      sortOrder: Number(fd.get('sortOrder') || 0)
    };
    try {
      await request('/admin/banners', { method: 'POST', body: JSON.stringify(body) });
      handleToast('Đã lưu banner');
      setBannerForm(false);
      setEditingBanner(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu banner');
    }
  }

  async function toggleBanner(id: number) {
    try {
      await request(`/admin/banners/${id}/toggle`, { method: 'PATCH' });
      handleToast('Đã đổi trạng thái banner');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi thao tác');
    }
  }

  async function deleteBanner(id: number) {
    if (!window.confirm('Xóa banner này?')) return;
    try {
      await request(`/admin/banners/${id}`, { method: 'DELETE' });
      handleToast('Đã xóa banner');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi xóa banner');
    }
  }

  // Reviews
  async function replyReviewSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reviewModal) return;
    const fd = new FormData(event.currentTarget);
    const reply = String(fd.get('reply') || '');
    try {
      await request(`/admin/reviews/${reviewModal.reviewId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ reply })
      });
      handleToast('Đã gửi phản hồi đánh giá');
      setReviewModal(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi phản hồi');
    }
  }

  async function deleteReview(id: number) {
    if (!window.confirm('Xóa đánh giá này?')) return;
    try {
      await request(`/admin/reviews/${id}`, { method: 'DELETE' });
      handleToast('Đã xóa đánh giá');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi xóa đánh giá');
    }
  }

  // Stores
  async function saveStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const body = {
      storeId: fd.get('storeId') ? Number(fd.get('storeId')) : undefined,
      storeName: String(fd.get('storeName')),
      phone: String(fd.get('phone')),
      address: String(fd.get('address')),
      latitude: String(fd.get('latitude') || '10.7731000'),
      longitude: String(fd.get('longitude') || '106.7042000')
    };
    try {
      await request('/admin/stores', { method: 'POST', body: JSON.stringify(body) });
      handleToast('Đã lưu cửa hàng');
      setStoreForm(false);
      setEditingStore(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu cửa hàng');
    }
  }

  async function toggleStore(id: number) {
    try {
      await request(`/admin/stores/${id}/toggle`, { method: 'PATCH' });
      handleToast('Đã đổi trạng thái chi nhánh');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi thao tác');
    }
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f5f0] text-[#6f4e37]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#6f4e37] border-t-transparent"></div>
          <p className="font-medium">Đang xác thực quyền truy cập Admin...</p>
        </div>
      </div>
    );
  }

  const menu = [
    ['dashboard', '📊 Tổng quan', 'Dashboard thống kê'],
    ['orders', '📦 Đơn hàng', 'Quản lý đơn & giao hàng'],
    ['products', '🧋 Sản phẩm', 'Danh mục & biến thể size'],
    ['toppings', '🍬 Topping', 'Topping đồ uống kèm theo'],
    ['categories', '🗂️ Danh mục', 'Phân loại đồ uống'],
    ['users', '👥 Tài khoản', 'Khách hàng & nhân viên'],
    ['coupons', '🎟️ Mã giảm giá', 'Voucher & khuyến mãi'],
    ['inventory', '🏬 Kho hàng', 'Theo dõi tồn kho'],
    ['banners', '🖼️ Banner', 'Ảnh quảng cáo trang chủ'],
    ['reviews', '⭐ Đánh giá', 'Phản hồi từ khách hàng'],
    ['stores', '🏪 Cửa hàng', 'Chi nhánh chuỗi đồ uống']
  ] as const;

  return (
    <div className="min-h-screen bg-[linear-gradient(135deg,#f8f5f0_0%,#fffcf8_55%,#f8efe2_100%)] text-[#2e211b]">
      {/* Toast message */}
      {message && (
        <div className="fixed top-5 right-5 z-50 animate-bounce rounded-2xl bg-[#6f4e37] px-5 py-3 text-sm font-semibold text-white shadow-xl">
          ✅ {message}
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full border-b border-[#e9dccf] bg-[#fffcf8]/95 p-6 backdrop-blur-md lg:w-80 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f1d6b7] text-2xl shadow-sm">
              ☕
            </div>
            <div>
              <div className="text-xl font-bold tracking-tight text-[#4a3325]">Coffee & Tea Admin</div>
              <div className="text-xs text-[#8c7a6b]">Hệ thống quản lý bán hàng</div>
            </div>
          </div>

          <nav className="mt-8 space-y-1.5">
            {menu.map(([key, label, desc]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSection(key);
                  setError('');
                }}
                className={`group flex w-full flex-col rounded-2xl px-4 py-3 text-left transition-all ${
                  section === key
                    ? 'bg-[#6f4e37] font-semibold text-white shadow-md shadow-[#6f4e37]/20'
                    : 'text-[#6b5e55] hover:bg-[#f1d6b7]/40 hover:text-[#4a3325]'
                }`}
              >
                <span className="text-sm font-semibold">{label}</span>
                <span className={`text-[11px] ${section === key ? 'text-amber-200' : 'text-[#9e8d80]'}`}>
                  {desc}
                </span>
              </button>
            ))}
          </nav>

          <div className="mt-8 rounded-2xl border border-[#e9dccf] bg-[#f8f5f0]/80 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#8c7a6b]">Trạng thái máy chủ</div>
            <div className="mt-2 flex items-center gap-2 font-medium text-[#7a9b58]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#7a9b58] animate-pulse"></span>
              Kết nối backend ổn định
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              localStorage.clear();
              router.replace('/login');
            }}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-100 transition"
          >
            🚪 Đăng xuất hệ thống
          </button>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-6 lg:p-10">
          <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#3f2a1d]">
                {menu.find(([k]) => k === section)?.[1]}
              </h1>
              <p className="mt-1 text-sm text-[#7a6b5f]">Bảng điều khiển và quản lý nghiệp vụ cửa hàng đồ uống.</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void loadData()}
                className="rounded-xl border border-[#e9dccf] bg-white px-4 py-2.5 text-xs font-semibold text-[#6f4e37] shadow-sm hover:bg-[#f8f5f0]"
              >
                🔄 Tải lại dữ liệu
              </button>
              <div className="rounded-full border border-[#7a9b58] bg-[#f5f8ee] px-4 py-2 text-xs font-semibold text-[#7a9b58]">
                Role: Administrator / Staff
              </div>
            </div>
          </header>

          {error && (
            <div className="mb-6 flex items-center justify-between rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700 shadow-sm">
              <span>⚠️ {error}</span>
              <button type="button" onClick={() => setError('')} className="font-bold">
                ✕
              </button>
            </div>
          )}

          {loading && (
            <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[#e9dccf] bg-white/80 p-4 text-sm text-[#6b5e55]">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#6f4e37] border-t-transparent"></div>
              Đang đồng bộ dữ liệu từ hệ thống...
            </div>
          )}

          {/* 1. DASHBOARD */}
          {section === 'dashboard' && stats && (
            <div className="space-y-8">
              {/* Stats Overview */}
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  icon="💰"
                  label="Tổng doanh thu"
                  value={`${Number(stats.totalRevenue).toLocaleString('vi-VN')} đ`}
                  sub="Đơn hàng hoàn thành"
                />
                <StatCard
                  icon="💵"
                  label="Doanh thu hôm nay"
                  value={`${Number(stats.todayRevenue).toLocaleString('vi-VN')} đ`}
                  sub="Tính từ 00:00 sáng"
                />
                <StatCard icon="📦" label="Tổng đơn hàng" value={stats.totalOrders} sub={`${stats.pendingOrders} đơn chờ xác nhận`} />
                <StatCard icon="👥" label="Khách hàng & Tài khoản" value={stats.totalUsers} sub={`${stats.totalProducts} sản phẩm kinh doanh`} />
              </div>

              {/* Status Breakdown & Top Selling */}
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="rounded-3xl border border-[#e9dccf] bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-[#3f2a1d]">Tỷ lệ trạng thái đơn</h3>
                  <div className="mt-4 space-y-3">
                    <StatusProgress label="Chờ xác nhận" count={stats.pendingOrders} total={stats.totalOrders} color="bg-amber-500" />
                    <StatusProgress label="Đã hoàn thành" count={stats.completedOrders} total={stats.totalOrders} color="bg-emerald-500" />
                    <StatusProgress label="Đã hủy" count={stats.cancelledOrders} total={stats.totalOrders} color="bg-rose-500" />
                  </div>
                </div>

                <div className="rounded-3xl border border-[#e9dccf] bg-white p-6 shadow-sm lg:col-span-2">
                  <h3 className="text-lg font-bold text-[#3f2a1d]">🏆 Top 5 Đồ Uống Bán Chạy Nhất</h3>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#e9dccf] text-xs font-semibold uppercase text-[#8c7a6b]">
                        <tr>
                          <th className="py-2">Sản phẩm</th>
                          <th className="py-2 text-center">Đã bán</th>
                          <th className="py-2 text-right">Doanh thu thu về</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f5ece3]">
                        {stats.topProducts.map((tp, idx) => (
                          <tr key={idx} className="hover:bg-[#f8f5f0]">
                            <td className="py-3 font-semibold text-[#4a3325]">{tp.productName}</td>
                            <td className="py-3 text-center font-bold text-[#6f4e37]">{tp.totalSold} ly</td>
                            <td className="py-3 text-right font-medium text-emerald-700">
                              {tp.totalRevenue.toLocaleString('vi-VN')} đ
                            </td>
                          </tr>
                        ))}
                        {stats.topProducts.length === 0 && (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-xs text-gray-500">
                              Chưa có dữ liệu thống kê sản phẩm
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. ORDERS */}
          {section === 'orders' && (
            <Panel
              title="Quản Lý Đơn Hàng"
              count={`${orders.length} đơn hàng`}
              action={
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    placeholder="Tìm mã đơn, tên, sđt..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && void loadData()}
                    className="rounded-xl border border-[#e9dccf] bg-white px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#6f4e37]"
                  />
                  <select
                    value={orderFilterStatus}
                    onChange={(e) => setOrderFilterStatus(e.target.value)}
                    className="rounded-xl border border-[#e9dccf] bg-white px-3.5 py-2 text-xs font-medium text-[#4a3325]"
                  >
                    <option value="">Tất cả trạng thái</option>
                    {orderStatuses.map(([val, lbl]) => (
                      <option key={val} value={val}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
              }
            >
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="border-b border-[#e9dccf] text-xs font-bold uppercase text-[#8c7a6b]">
                    <tr>
                      <th className="p-3.5">Mã đơn</th>
                      <th className="p-3.5">Khách hàng</th>
                      <th className="p-3.5">Cửa hàng</th>
                      <th className="p-3.5">Ngày đặt</th>
                      <th className="p-3.5">Tổng tiền</th>
                      <th className="p-3.5">Trạng thái</th>
                      <th className="p-3.5 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f5ece3]">
                    {orders.map((item) => {
                      const statusConfig = orderStatuses.find(([val]) => val === item.orderStatus);
                      return (
                        <tr key={item.orderId} className="hover:bg-[#fcf9f5]">
                          <td className="p-3.5 font-bold text-[#6f4e37]">{item.orderCode}</td>
                          <td className="p-3.5">
                            <div className="font-medium text-[#2e211b]">{item.customerName}</div>
                            <div className="text-xs text-[#8c7a6b]">{item.shipPhone}</div>
                          </td>
                          <td className="p-3.5 text-xs text-[#6b5e55]">{item.storeName}</td>
                          <td className="p-3.5 text-xs text-[#6b5e55]">
                            {new Date(item.createdAt).toLocaleString('vi-VN')}
                          </td>
                          <td className="p-3.5 font-bold text-[#4a3325]">
                            {Number(item.total).toLocaleString('vi-VN')} đ
                          </td>
                          <td className="p-3.5">
                            <select
                              value={item.orderStatus}
                              onChange={(e) => void changeOrderStatus(item.orderId, e.target.value)}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold focus:outline-none ${
                                statusConfig ? statusConfig[2] : 'bg-gray-100 border-gray-300'
                              }`}
                            >
                              {orderStatuses.map(([val, lbl]) => (
                                <option key={val} value={val}>
                                  {lbl}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => void openOrderDetail(item.orderId)}
                              className="rounded-xl border border-[#6f4e37] bg-white px-3 py-1.5 text-xs font-semibold text-[#6f4e37] hover:bg-[#6f4e37] hover:text-white transition"
                            >
                              🔍 Chi tiết
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}

          {/* 3. PRODUCTS */}
          {section === 'products' && (
            <Panel
              title="Quản Lý Sản Phẩm & Biến Thể Size"
              count={`${products.length} sản phẩm`}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductForm(true);
                  }}
                  className="rounded-xl bg-[#6f4e37] px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#5a3d2b]"
                >
                  ➕ Thêm sản phẩm mới
                </button>
              }
            >
              {productForm && (
                <ProductFormModal
                  product={editingProduct}
                  categories={categories}
                  toppings={toppings}
                  onSubmit={saveProduct}
                  onClose={() => {
                    setProductForm(false);
                    setEditingProduct(null);
                  }}
                />
              )}

              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {products.map((item) => {
                  const imgUrl = formatImageUrl(item.thumbnail);
                  return (
                    <div key={item.productId} className="flex flex-col justify-between rounded-2xl border border-[#e9dccf] bg-white p-5 shadow-sm">
                      <div>
                        {/* Thumbnail Image display */}
                        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#f8f5f0] border border-[#e9dccf] mb-3 flex items-center justify-center text-4xl shadow-inner">
                          {imgUrl ? (
                            <img src={imgUrl} alt={item.name} className="h-full w-full object-cover object-center" />
                          ) : (
                            <span>☕</span>
                          )}
                        </div>

                        <div className="flex items-start justify-between gap-3">
                          <div className="font-bold text-base text-[#3f2a1d]">{item.name}</div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              item.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {item.status === 'active' ? 'Đang bán' : 'Tạm ẩn'}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-[#8c7a6b]">Category: {item.categoryName || 'Chưa phân loại'}</div>
                        <div className="mt-2 text-xs text-[#6b5e55] line-clamp-2">{item.description || 'Chưa có mô tả sản phẩm'}</div>

                        {/* Variants list */}
                        <div className="mt-3 rounded-xl bg-[#f8f5f0] p-3 text-xs">
                          <div className="font-semibold text-[#6f4e37]">Các size & Giá bán:</div>
                          <div className="mt-1 flex flex-wrap gap-2">
                            {item.variants?.map((v, i) => (
                              <span key={i} className="rounded-lg bg-white px-2 py-1 text-[11px] border border-[#e9dccf]">
                                Size <b>{v.size}</b>: {v.price.toLocaleString('vi-VN')}đ
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex gap-2 border-t border-[#f5ece3] pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(item);
                            setProductForm(true);
                          }}
                          className="flex-1 rounded-xl border border-[#c08a4b] bg-white py-2 text-xs font-semibold text-[#6f4e37] hover:bg-[#f8f5f0]"
                        >
                          ✏️ Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleProduct(item.productId)}
                          className={`flex-1 rounded-xl border py-2 text-xs font-semibold ${
                            item.status === 'active' ? 'border-red-300 text-red-600 hover:bg-red-50' : 'border-emerald-300 text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          {item.status === 'active' ? '👁️ Ẩn' : '👁️ Hiện'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}

          {/* 4. TOPPINGS */}
          {section === 'toppings' && (
            <Panel
              title="Quản Lý Topping Đồ Uống"
              count={`${toppings.length} topping`}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setEditingTopping(null);
                    setToppingForm(true);
                  }}
                  className="rounded-xl bg-[#6f4e37] px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#5a3d2b]"
                >
                  ➕ Thêm Topping
                </button>
              }
            >
              {toppingForm && (
                <ToppingFormModal
                  topping={editingTopping}
                  onSubmit={saveTopping}
                  onClose={() => {
                    setToppingForm(false);
                    setEditingTopping(null);
                  }}
                />
              )}

              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {toppings.map((item) => (
                  <div key={item.toppingId} className="flex flex-col justify-between rounded-2xl border border-[#e9dccf] bg-white p-4 shadow-sm">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-sm text-[#3f2a1d]">{item.name}</div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            item.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {item.status === 'active' ? 'Hoạt động' : 'Tắt'}
                        </span>
                      </div>
                      <div className="mt-2 text-sm font-extrabold text-[#6f4e37]">
                        +{item.price.toLocaleString('vi-VN')} đ
                      </div>
                    </div>
                    <div className="mt-4 flex gap-2 pt-2 border-t border-[#f5ece3]">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTopping(item);
                          setToppingForm(true);
                        }}
                        className="flex-1 rounded-lg border border-[#c08a4b] py-1.5 text-xs font-semibold text-[#6f4e37]"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleTopping(item.toppingId)}
                        className="flex-1 rounded-lg border border-gray-300 py-1.5 text-xs font-semibold text-gray-700"
                      >
                        Bật/Tắt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {/* 5. CATEGORIES */}
          {section === 'categories' && (
            <Panel
              title="Quản Lý Danh Mục Đồ Uống"
              count={`${categories.length} danh mục`}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setCategoryForm(true);
                  }}
                  className="rounded-xl bg-[#6f4e37] px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#5a3d2b]"
                >
                  ➕ Thêm danh mục
                </button>
              }
            >
              {categoryForm && (
                <CategoryFormModal
                  category={editingCategory}
                  onSubmit={saveCategory}
                  onClose={() => {
                    setCategoryForm(false);
                    setEditingCategory(null);
                  }}
                />
              )}

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {categories.map((item) => (
                  <div key={item.categoryId} className="rounded-2xl border border-[#e9dccf] bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-[#3f2a1d]">{item.categoryName}</div>
                      <span className="rounded-full bg-[#f1d6b7] px-2.5 py-0.5 text-xs font-bold text-[#6f4e37]">
                        {item.productCount || 0} sản phẩm
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#7a6b5f]">{item.description || 'Chưa có mô tả'}</p>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(item);
                          setCategoryForm(true);
                        }}
                        className="rounded-lg border border-[#c08a4b] px-3 py-1.5 text-xs font-semibold text-[#6f4e37]"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleCategory(item.categoryId)}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700"
                      >
                        Bật/Tắt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {/* 6. USERS */}
          {section === 'users' && (
            <Panel
              title="Quản Lý Tài Khoản & Phân Quyền"
              count={`${users.length} tài khoản`}
              action={
                <input
                  type="text"
                  placeholder="Tìm tên, email, sđt..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void loadData()}
                  className="rounded-xl border border-[#e9dccf] bg-white px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#6f4e37]"
                />
              }
            >
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="border-b border-[#e9dccf] text-xs font-bold uppercase text-[#8c7a6b]">
                    <tr>
                      <th className="p-3.5">Họ tên</th>
                      <th className="p-3.5">Email / SĐT</th>
                      <th className="p-3.5">Điểm tích lũy</th>
                      <th className="p-3.5">Số đơn đã đặt</th>
                      <th className="p-3.5">Vai trò</th>
                      <th className="p-3.5 text-center">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f5ece3]">
                    {users.map((item) => (
                      <tr key={item.userId} className="hover:bg-[#fcf9f5]">
                        <td className="p-3.5 font-bold text-[#3f2a1d]">{item.fullName}</td>
                        <td className="p-3.5">
                          <div className="text-xs font-medium text-[#4a3325]">{item.email}</div>
                          <div className="text-xs text-[#8c7a6b]">{item.phone || 'Chưa cập nhật'}</div>
                        </td>
                        <td className="p-3.5 font-semibold text-amber-700">{item.totalPoint} pt</td>
                        <td className="p-3.5 font-medium">{item.orderCount} đơn</td>
                        <td className="p-3.5">
                          <select
                            value={item.roleId}
                            onChange={(e) => void updateUserRole(item.userId, Number(e.target.value))}
                            className="rounded-lg border border-[#e9dccf] bg-white px-2.5 py-1 text-xs font-semibold focus:outline-none"
                          >
                            {roles.map((r) => (
                              <option key={r.roleId} value={r.roleId}>
                                {r.roleName.toUpperCase()}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => void toggleUserStatus(item.userId)}
                            className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                              item.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {item.status === 'active' ? 'Hoạt động' : 'Đã khóa'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}

          {/* 7. COUPONS */}
          {section === 'coupons' && (
            <Panel
              title="Quản Lý Mã Giảm Giá / Khuyến Mãi"
              count={`${coupons.length} mã`}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setEditingCoupon(null);
                    setCouponForm(true);
                  }}
                  className="rounded-xl bg-[#6f4e37] px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#5a3d2b]"
                >
                  ➕ Tạo Voucher Mới
                </button>
              }
            >
              {couponForm && (
                <CouponFormModal
                  coupon={editingCoupon}
                  onSubmit={saveCoupon}
                  onClose={() => {
                    setCouponForm(false);
                    setEditingCoupon(null);
                  }}
                />
              )}

              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {coupons.map((item) => (
                  <div key={item.couponId} className="rounded-2xl border border-[#e9dccf] bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="rounded-xl border border-[#6f4e37] bg-[#f1d6b7] px-3 py-1 font-mono text-sm font-extrabold text-[#6f4e37]">
                        {item.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => void toggleCoupon(item.couponId)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          item.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {item.status === 'active' ? 'Kích hoạt' : 'Tắt'}
                      </button>
                    </div>

                    <div className="mt-3 text-sm font-bold text-[#3f2a1d]">
                      Giảm:{' '}
                      {item.discountType === 'percentage'
                        ? `${item.discountValue}%`
                        : `${item.discountValue.toLocaleString('vi-VN')}đ`}
                    </div>

                    <div className="mt-2 space-y-1 text-xs text-[#7a6b5f]">
                      <div>Đơn tối thiểu: {item.minOrder.toLocaleString('vi-VN')}đ</div>
                      <div>Số lượng mã: {item.quantity} lượt</div>
                      <div>
                        Hạn từ: {new Date(item.startDate).toLocaleDateString('vi-VN')} đến{' '}
                        {new Date(item.endDate).toLocaleDateString('vi-VN')}
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2 border-t border-[#f5ece3] pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCoupon(item);
                          setCouponForm(true);
                        }}
                        className="flex-1 rounded-xl border border-[#c08a4b] py-1.5 text-xs font-semibold text-[#6f4e37]"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteCoupon(item.couponId)}
                        className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {/* 8. INVENTORY */}
          {section === 'inventory' && (
            <Panel title="Theo Dõi & Quản Lý Tồn Kho" count={`${inventory.length} biến thể size`}>
              {inventoryModal && (
                <InventoryModal
                  item={inventoryModal}
                  onSubmit={updateInventorySubmit}
                  onClose={() => setInventoryModal(null)}
                />
              )}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="border-b border-[#e9dccf] text-xs font-bold uppercase text-[#8c7a6b]">
                    <tr>
                      <th className="p-3.5">Sản phẩm</th>
                      <th className="p-3.5">Size</th>
                      <th className="p-3.5">Mã SKU</th>
                      <th className="p-3.5 text-center">Số lượng tồn</th>
                      <th className="p-3.5 text-center">Trạng thái kho</th>
                      <th className="p-3.5 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f5ece3]">
                    {inventory.map((item) => (
                      <tr key={item.inventoryId} className="hover:bg-[#fcf9f5]">
                        <td className="p-3.5 font-bold text-[#3f2a1d]">{item.productName}</td>
                        <td className="p-3.5 font-semibold text-[#6f4e37]">Size {item.size}</td>
                        <td className="p-3.5 font-mono text-xs text-gray-600">{item.sku}</td>
                        <td className="p-3.5 text-center font-extrabold text-base">{item.quantity}</td>
                        <td className="p-3.5 text-center">
                          {item.status === 'in_stock' && (
                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                              Còn hàng
                            </span>
                          )}
                          {item.status === 'low_stock' && (
                            <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800">
                              ⚠️ Sắp hết
                            </span>
                          )}
                          {item.status === 'out_of_stock' && (
                            <span className="rounded-full bg-rose-100 px-3 py-1 text-[11px] font-bold text-rose-800">
                              🚫 Hết hàng
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => setInventoryModal(item)}
                            className="rounded-xl border border-[#6f4e37] bg-white px-3 py-1.5 text-xs font-semibold text-[#6f4e37] hover:bg-[#6f4e37] hover:text-white"
                          >
                            ➕ Nhập / Điều chỉnh
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}

          {/* 9. BANNERS */}
          {section === 'banners' && (
            <Panel
              title="Quản Lý Banner Quảng Cáo"
              count={`${banners.length} banner`}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setEditingBanner(null);
                    setBannerForm(true);
                  }}
                  className="rounded-xl bg-[#6f4e37] px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#5a3d2b]"
                >
                  ➕ Thêm Banner Mới
                </button>
              }
            >
              {bannerForm && (
                <BannerFormModal
                  banner={editingBanner}
                  onSubmit={saveBanner}
                  onClose={() => {
                    setBannerForm(false);
                    setEditingBanner(null);
                  }}
                />
              )}

              <div className="grid gap-5 md:grid-cols-2">
                {banners.map((item) => (
                  <div key={item.bannerId} className="rounded-2xl border border-[#e9dccf] bg-white p-4 shadow-sm">
                    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#f8f5f0]">
                      <img src={formatImageUrl(item.image)} alt={item.title || 'Banner'} className="h-full w-full object-cover" />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="font-bold text-[#3f2a1d]">{item.title || 'Không có tiêu đề'}</div>
                      <span className="text-xs text-[#8c7a6b]">Thứ tự: {item.sortOrder}</span>
                    </div>
                    <div className="mt-3 flex gap-2 border-t border-[#f5ece3] pt-2">
                      <button
                        type="button"
                        onClick={() => void toggleBanner(item.bannerId)}
                        className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                          item.status === 'active' ? 'border-emerald-300 text-emerald-700' : 'border-gray-300 text-gray-700'
                        }`}
                      >
                        {item.status === 'active' ? 'Bật' : 'Tắt'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteBanner(item.bannerId)}
                        className="rounded-lg border border-red-300 bg-red-50 px-3 py-1 text-xs font-semibold text-red-600"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {/* 10. REVIEWS */}
          {section === 'reviews' && (
            <Panel title="Quản Lý Đánh Giá Từ Khách Hàng" count={`${reviews.length} đánh giá`}>
              {reviewModal && (
                <ReviewReplyModal
                  review={reviewModal}
                  onSubmit={replyReviewSubmit}
                  onClose={() => setReviewModal(null)}
                />
              )}

              <div className="space-y-4">
                {reviews.map((item) => (
                  <div key={item.reviewId} className="rounded-2xl border border-[#e9dccf] bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-[#3f2a1d]">{item.userName}</span>
                        <span className="ml-2 text-xs text-[#8c7a6b]">đã đánh giá</span>
                        <span className="ml-1 font-bold text-[#6f4e37]">{item.productName}</span>
                      </div>
                      <div className="text-amber-500 font-bold">{'⭐'.repeat(item.rating)}</div>
                    </div>

                    <p className="mt-2 text-sm text-[#4a3325]">{item.comment || 'Khách hàng không để lại nhận xét'}</p>

                    {item.reply && (
                      <div className="mt-3 rounded-xl bg-[#f8f5f0] p-3 text-xs text-[#6f4e37]">
                        <span className="font-bold">Trả lời từ Admin:</span> {item.reply}
                      </div>
                    )}

                    <div className="mt-3 flex gap-2 border-t border-[#f5ece3] pt-2">
                      <button
                        type="button"
                        onClick={() => setReviewModal(item)}
                        className="rounded-lg border border-[#6f4e37] px-3 py-1 text-xs font-semibold text-[#6f4e37]"
                      >
                        💬 Phản hồi
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteReview(item.reviewId)}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-600"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {/* 11. STORES */}
          {section === 'stores' && (
            <Panel
              title="Quản Lý Chi Nhánh Cửa Hàng"
              count={`${stores.length} chi nhánh`}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setEditingStore(null);
                    setStoreForm(true);
                  }}
                  className="rounded-xl bg-[#6f4e37] px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#5a3d2b]"
                >
                  ➕ Thêm Chi Nhánh Mới
                </button>
              }
            >
              {storeForm && (
                <StoreFormModal
                  store={editingStore}
                  onSubmit={saveStore}
                  onClose={() => {
                    setStoreForm(false);
                    setEditingStore(null);
                  }}
                />
              )}

              <div className="grid gap-5 md:grid-cols-2">
                {stores.map((item) => (
                  <div key={item.storeId} className="rounded-2xl border border-[#e9dccf] bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-base text-[#3f2a1d]">{item.storeName}</div>
                      <button
                        type="button"
                        onClick={() => void toggleStore(item.storeId)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          item.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {item.status === 'active' ? 'Đang mở cửa' : 'Đóng cửa'}
                      </button>
                    </div>
                    <div className="mt-3 space-y-1 text-xs text-[#6b5e55]">
                      <div>📍 Địa chỉ: {item.address}</div>
                      <div>📞 Hotline: {item.phone}</div>
                    </div>
                    <div className="mt-4 flex gap-2 border-t border-[#f5ece3] pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStore(item);
                          setStoreForm(true);
                        }}
                        className="rounded-xl border border-[#c08a4b] px-4 py-1.5 text-xs font-semibold text-[#6f4e37]"
                      >
                        Sửa thông tin
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {/* Modal Order Detail */}
          {selectedOrderDetail && (
            <OrderDetailModal
              order={selectedOrderDetail}
              onClose={() => setSelectedOrderDetail(null)}
              onStatusChange={(status, note) => void changeOrderStatus(selectedOrderDetail.orderId, status, note)}
            />
          )}
        </main>
      </div>
    </div>
  );
}

// UI COMPONENTS
function StatCard({ icon, label, value, sub }: { icon: string; label: string; value: string | number; sub: string }) {
  return (
    <div className="rounded-3xl border border-[#e9dccf] bg-white p-6 shadow-sm hover:shadow-md transition">
      <div className="flex items-center justify-between">
        <span className="text-[#8c7a6b] text-xs font-bold uppercase tracking-wider">{label}</span>
        <span className="text-2xl">{icon}</span>
      </div>
      <div className="mt-3 text-2xl font-extrabold text-[#3f2a1d]">{value}</div>
      <div className="mt-1 text-xs font-medium text-[#7a9b58]">{sub}</div>
    </div>
  );
}

function StatusProgress({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs font-semibold text-[#4a3325]">
        <span>{label}</span>
        <span>
          {count} ({percent}%)
        </span>
      </div>
      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#f8f5f0]">
        <div className={`h-full ${color}`} style={{ width: `${percent}%` }}></div>
      </div>
    </div>
  );
}

function Panel({ title, count, action, children }: { title: string; count: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-[#e9dccf] bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#f5ece3] pb-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#3f2a1d]">{title}</h2>
          <span className="text-xs font-medium text-[#8c7a6b]">{count}</span>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

// MODAL FORMS
function OrderDetailModal({
  order,
  onClose,
  onStatusChange
}: {
  order: OrderDetail;
  onClose: () => void;
  onStatusChange: (status: string, note?: string) => void;
}) {
  const [noteInput, setNoteInput] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e9dccf] pb-4">
          <div>
            <h3 className="text-xl font-bold text-[#3f2a1d]">Chi Tiết Đơn Hàng #{order.orderCode}</h3>
            <span className="text-xs text-[#8c7a6b]">Ngày đặt: {new Date(order.createdAt).toLocaleString('vi-VN')}</span>
          </div>
          <button type="button" onClick={onClose} className="rounded-full bg-[#f8f5f0] p-2 text-sm font-bold">
            ✕
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {/* Customer & Shipping */}
          <div className="grid gap-4 sm:grid-cols-2 rounded-2xl bg-[#f8f5f0] p-4 text-xs">
            <div>
              <div className="font-bold text-[#6f4e37]">👤 Người Đặt Hàng</div>
              <div className="mt-1 font-medium">{order.customer.fullName}</div>
              <div>Email: {order.customer.email || 'N/A'}</div>
              <div>SĐT: {order.customer.phone}</div>
            </div>
            <div>
              <div className="font-bold text-[#6f4e37]">📍 Địa Chỉ Giao Hàng</div>
              <div className="mt-1 font-medium">{order.shipping.receiverName} - {order.shipping.phone}</div>
              <div>
                {[order.shipping.street, order.shipping.ward, order.shipping.district, order.shipping.province]
                  .filter(Boolean)
                  .join(', ')}
              </div>
            </div>
          </div>

          {/* Items */}
          <div>
            <h4 className="font-bold text-[#3f2a1d] text-sm">Danh Sách Món Đã Đặt:</h4>
            <div className="mt-2 divide-y divide-[#f5ece3] border-y border-[#e9dccf]">
              {order.items.map((item) => (
                <div key={item.orderItemId} className="py-3 flex justify-between items-center text-xs">
                  <div>
                    <div className="font-bold text-[#4a3325]">
                      {item.productName} (Size {item.size}) x {item.quantity}
                    </div>
                    {item.toppings.length > 0 && (
                      <div className="text-[11px] text-[#8c7a6b]">
                        Topping: {item.toppings.map((t) => `${t.name} (+${t.price}đ)`).join(', ')}
                      </div>
                    )}
                    {(item.sugarLevel || item.iceLevel) && (
                      <div className="text-[11px] text-amber-700">
                        Đường: {item.sugarLevel || '100%'} | Đá: {item.iceLevel || '100%'}
                      </div>
                    )}
                  </div>
                  <div className="font-extrabold text-[#6f4e37]">{item.lineTotal.toLocaleString('vi-VN')} đ</div>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing summary */}
          <div className="rounded-2xl border border-[#e9dccf] p-4 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span>Tạm tính món:</span>
              <span>{order.subtotal.toLocaleString('vi-VN')} đ</span>
            </div>
            <div className="flex justify-between">
              <span>Phí vận chuyển:</span>
              <span>+{order.shippingFee.toLocaleString('vi-VN')} đ</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Giảm giá voucher ({order.coupon?.code}):</span>
                <span>-{order.discount.toLocaleString('vi-VN')} đ</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#e9dccf] pt-2 text-sm font-extrabold text-[#3f2a1d]">
              <span>Tổng thanh toán ({order.paymentMethod}):</span>
              <span className="text-[#6f4e37]">{order.total.toLocaleString('vi-VN')} đ</span>
            </div>
          </div>

          {/* Change Status */}
          <div className="rounded-2xl bg-amber-50 p-4 border border-amber-200">
            <div className="font-bold text-xs text-[#6f4e37]">Cập nhật trạng thái đơn hàng</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {orderStatuses.map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onStatusChange(val, noteInput)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                    order.orderStatus === val ? 'bg-[#6f4e37] text-white' : 'bg-white border border-[#e9dccf] text-[#4a3325]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductFormModal({
  product,
  categories,
  toppings,
  onSubmit,
  onClose
}: {
  product: Product | null;
  categories: Category[];
  toppings: Topping[];
  onSubmit: (e: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onClose: () => void;
}) {
  const [thumbnail, setThumbnail] = useState(product?.thumbnail || '');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSubmit(e);
    } finally {
      setIsSaving(false);
    }
  };

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError('');

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') || '' : '';
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_URL}/admin/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Tải ảnh thất bại');

      setThumbnail(data.url || data.fullUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Tải ảnh thất bại');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <h3 className="text-xl font-bold text-[#3f2a1d]">{product ? 'Sửa Sản Phẩm' : 'Thêm Sản Phẩm Mới'}</h3>

        <input type="hidden" name="productId" value={product?.productId || ''} />

        <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
          <label className="font-semibold">
            Tên sản phẩm *
            <input required name="name" defaultValue={product?.name || ''} className="mt-1 w-full rounded-xl border p-2.5" />
          </label>
          <label className="font-semibold">
            Đường dẫn (Slug) *
            <input required name="slug" defaultValue={product?.slug || ''} className="mt-1 w-full rounded-xl border p-2.5" />
          </label>
          <label className="font-semibold">
            Danh mục *
            <select name="categoryId" defaultValue={product?.categoryId || categories[0]?.categoryId} className="mt-1 w-full rounded-xl border p-2.5">
              {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {c.categoryName}
                </option>
              ))}
            </select>
          </label>

          {/* IMAGE UPLOAD SECTION */}
          <div className="font-semibold sm:col-span-2 rounded-2xl bg-[#f8f5f0] p-4 border border-[#e9dccf]">
            <div className="text-[#6f4e37] font-bold mb-2">📸 Hình Ảnh Sản Phẩm (Tải lên / Upload)</div>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              {/* Preview image */}
              <div className="h-28 w-28 flex-shrink-0 overflow-hidden rounded-2xl border border-[#e9dccf] bg-white flex items-center justify-center text-3xl shadow-sm">
                {thumbnail ? (
                  <img src={formatImageUrl(thumbnail)} alt="Preview" className="h-full w-full object-cover object-center" />
                ) : (
                  '☕'
                )}
              </div>

              <div className="flex-1 space-y-2 w-full">
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6f4e37] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#5a3d2b] transition">
                  {uploading ? '⌛ Đang tải hình lên...' : '📂 Chọn file ảnh từ máy tính (Tải lên)'}
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" disabled={uploading} />
                </label>
                {uploadError && <p className="text-xs text-red-600 font-medium">⚠️ {uploadError}</p>}
                <div>
                  <span className="text-[11px] text-[#7a6b5f]">Hoặc nhập / dán URL ảnh trực tiếp:</span>
                  <input
                    name="thumbnail"
                    value={thumbnail}
                    onChange={(e) => setThumbnail(e.target.value)}
                    placeholder="VD: /uploads/image.jpg hoặc https://..."
                    className="mt-1 w-full rounded-xl border bg-white p-2 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          <label className="font-semibold sm:col-span-2">
            Mô tả sản phẩm
            <textarea name="description" defaultValue={product?.description || ''} className="mt-1 w-full rounded-xl border p-2.5" rows={2} />
          </label>
        </div>

        {/* Variants configuration */}
        <div className="mt-4 rounded-2xl bg-[#f8f5f0] p-4 text-xs">
          <div className="font-bold text-[#6f4e37]">Biến thể Kích Thước (Sizes) & Giá Bán:</div>
          <div className="mt-2 space-y-2">
            {['S', 'M', 'L'].map((size) => {
              const existingVar = product?.variants?.find((v) => v.size === size);
              return (
                <div key={size} className="flex items-center gap-2">
                  <input type="hidden" name="size[]" value={size} />
                  <span className="w-12 font-bold">Size {size}:</span>
                  <input
                    type="number"
                    name="price[]"
                    placeholder="Giá bán (VNĐ)"
                    defaultValue={existingVar?.price || ''}
                    className="w-full rounded-lg border bg-white p-2"
                  />
                  <input
                    type="text"
                    name="sku[]"
                    placeholder="SKU"
                    defaultValue={existingVar?.sku || ''}
                    className="w-full rounded-lg border bg-white p-2"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Toppings assignment */}
        <div className="mt-4 rounded-2xl bg-[#f8f5f0] p-4 text-xs">
          <div className="font-bold text-[#6f4e37]">Toppings Cho Phép Đi Kèm:</div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {toppings.map((t) => (
              <label key={t.toppingId} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="toppingIds"
                  value={t.toppingId}
                  defaultChecked={product?.toppingIds?.includes(t.toppingId)}
                />
                <span>{t.name} (+{t.price}đ)</span>
              </label>
            ))}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2 text-xs font-semibold" disabled={isSaving}>
            Hủy
          </button>
          <button type="submit" disabled={isSaving || uploading} className="rounded-xl bg-[#6f4e37] px-5 py-2 text-xs font-bold text-white disabled:opacity-50">
            {isSaving ? 'Đang lưu...' : 'Lưu Sản Phẩm'}
          </button>
        </div>
      </form>
    </div>
  );
}

function ToppingFormModal({ topping, onSubmit, onClose }: { topping: Topping | null; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl text-xs space-y-4">
        <h3 className="text-lg font-bold text-[#3f2a1d]">{topping ? 'Sửa Topping' : 'Thêm Topping Mới'}</h3>
        <input type="hidden" name="toppingId" value={topping?.toppingId || ''} />
        <label className="block font-semibold">
          Tên Topping *
          <input required name="name" defaultValue={topping?.name || ''} className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <label className="block font-semibold">
          Giá cộng thêm (VNĐ) *
          <input required type="number" name="price" defaultValue={topping?.price || ''} className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2 font-semibold">
            Hủy
          </button>
          <button className="rounded-xl bg-[#6f4e37] px-5 py-2 font-bold text-white">Lưu Topping</button>
        </div>
      </form>
    </div>
  );
}

function CategoryFormModal({ category, onSubmit, onClose }: { category: Category | null; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl text-xs space-y-4">
        <h3 className="text-lg font-bold text-[#3f2a1d]">{category ? 'Sửa Danh Mục' : 'Thêm Danh Mục Mới'}</h3>
        <input type="hidden" name="categoryId" value={category?.categoryId || ''} />
        <label className="block font-semibold">
          Tên danh mục *
          <input required name="categoryName" defaultValue={category?.categoryName || ''} className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <label className="block font-semibold">
          Mô tả
          <textarea name="description" defaultValue={category?.description || ''} className="mt-1 w-full rounded-xl border p-2.5" rows={2} />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2 font-semibold">
            Hủy
          </button>
          <button className="rounded-xl bg-[#6f4e37] px-5 py-2 font-bold text-white">Lưu Danh Mục</button>
        </div>
      </form>
    </div>
  );
}

function CouponFormModal({ coupon, onSubmit, onClose }: { coupon: CouponItem | null; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl text-xs space-y-3">
        <h3 className="text-lg font-bold text-[#3f2a1d]">{coupon ? 'Sửa Mã Giảm Giá' : 'Thêm Mã Giảm Giá Mới'}</h3>
        <input type="hidden" name="couponId" value={coupon?.couponId || ''} />
        <label className="block font-semibold">
          Mã Voucher (Code) *
          <input required name="code" defaultValue={coupon?.code || ''} className="mt-1 w-full rounded-xl border p-2 font-mono uppercase" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="font-semibold">
            Loại giảm gia *
            <select name="discountType" defaultValue={coupon?.discountType || 'percentage'} className="mt-1 w-full rounded-xl border p-2">
              <option value="percentage">Phần trăm (%)</option>
              <option value="fixed_amount">Số tiền cố định (đ)</option>
            </select>
          </label>
          <label className="font-semibold">
            Giá trị giảm *
            <input required type="number" name="discountValue" defaultValue={coupon?.discountValue || ''} className="mt-1 w-full rounded-xl border p-2" />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="font-semibold">
            Đơn tối thiểu (đ)
            <input type="number" name="minOrder" defaultValue={coupon?.minOrder || 0} className="mt-1 w-full rounded-xl border p-2" />
          </label>
          <label className="font-semibold">
            Số lượng mã
            <input type="number" name="quantity" defaultValue={coupon?.quantity || 100} className="mt-1 w-full rounded-xl border p-2" />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="font-semibold">
            Ngày bắt đầu *
            <input required type="date" name="startDate" defaultValue={coupon?.startDate ? coupon.startDate.split('T')[0] : ''} className="mt-1 w-full rounded-xl border p-2" />
          </label>
          <label className="font-semibold">
            Ngày kết thúc *
            <input required type="date" name="endDate" defaultValue={coupon?.endDate ? coupon.endDate.split('T')[0] : ''} className="mt-1 w-full rounded-xl border p-2" />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2 font-semibold">
            Hủy
          </button>
          <button className="rounded-xl bg-[#6f4e37] px-5 py-2 font-bold text-white">Lưu Mã</button>
        </div>
      </form>
    </div>
  );
}

function InventoryModal({ item, onSubmit, onClose }: { item: InventoryItem; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl text-xs space-y-4">
        <h3 className="text-lg font-bold text-[#3f2a1d]">Nhập / Điều Chỉnh Tồn Kho</h3>
        <div className="rounded-xl bg-[#f8f5f0] p-3">
          <div className="font-bold text-[#6f4e37]">{item.productName} (Size {item.size})</div>
          <div className="text-[11px] text-gray-600">Số lượng hiện tại trong kho: <b>{item.quantity}</b></div>
        </div>
        <input type="hidden" name="variantId" value={item.variantId} />
        <label className="block font-semibold">
          Loại thao tác:
          <select name="type" className="mt-1 w-full rounded-xl border p-2.5">
            <option value="import">➕ Nhập thêm hàng (+)</option>
            <option value="set">📌 Đặt số lượng cố định (=)</option>
            <option value="export">➖ Xuất kho (-)</option>
          </select>
        </label>
        <label className="block font-semibold">
          Số lượng *
          <input required type="number" min="1" name="quantity" defaultValue="50" className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <label className="block font-semibold">
          Ghi chú nhập kho
          <input name="note" placeholder="VD: Nhập thêm nguyên liệu từ xưởng..." className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2 font-semibold">
            Hủy
          </button>
          <button className="rounded-xl bg-[#6f4e37] px-5 py-2 font-bold text-white">Xác Nhận Cập Nhật Kho</button>
        </div>
      </form>
    </div>
  );
}

function BannerFormModal({ banner, onSubmit, onClose }: { banner: BannerItem | null; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl text-xs space-y-4">
        <h3 className="text-lg font-bold text-[#3f2a1d]">{banner ? 'Sửa Banner' : 'Thêm Banner Mới'}</h3>
        <input type="hidden" name="bannerId" value={banner?.bannerId || ''} />
        <label className="block font-semibold">
          Đường dẫn ảnh Banner *
          <input required name="image" defaultValue={banner?.image || ''} placeholder="/images/banners/..." className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <label className="block font-semibold">
          Tiêu đề banner
          <input name="title" defaultValue={banner?.title || ''} className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <label className="block font-semibold">
          Liên kết khi bấm vào (Link)
          <input name="link" defaultValue={banner?.link || ''} className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <label className="block font-semibold">
          Thứ tự hiển thị
          <input type="number" name="sortOrder" defaultValue={banner?.sortOrder || 0} className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2 font-semibold">
            Hủy
          </button>
          <button className="rounded-xl bg-[#6f4e37] px-5 py-2 font-bold text-white">Lưu Banner</button>
        </div>
      </form>
    </div>
  );
}

function ReviewReplyModal({ review, onSubmit, onClose }: { review: ReviewItem; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl text-xs space-y-4">
        <h3 className="text-lg font-bold text-[#3f2a1d]">Phản Hồi Đánh Giá Của {review.userName}</h3>
        <div className="rounded-xl bg-[#f8f5f0] p-3">
          <div className="font-semibold text-[#6f4e37]">{review.productName} ({'⭐'.repeat(review.rating)})</div>
          <div className="mt-1 italic text-gray-600">"{review.comment}"</div>
        </div>
        <label className="block font-semibold">
          Nội dung phản hồi *
          <textarea required name="reply" defaultValue={review.reply || ''} placeholder="Cảm ơn bạn đã phản hồi dịch vụ..." className="mt-1 w-full rounded-xl border p-2.5" rows={3} />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2 font-semibold">
            Hủy
          </button>
          <button className="rounded-xl bg-[#6f4e37] px-5 py-2 font-bold text-white">Gửi Phản Hồi</button>
        </div>
      </form>
    </div>
  );
}

function StoreFormModal({ store, onSubmit, onClose }: { store: StoreItem | null; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl text-xs space-y-4">
        <h3 className="text-lg font-bold text-[#3f2a1d]">{store ? 'Sửa Cửa Hàng' : 'Thêm Chi Nhánh Mới'}</h3>
        <input type="hidden" name="storeId" value={store?.storeId || ''} />
        <label className="block font-semibold">
          Tên chi nhánh *
          <input required name="storeName" defaultValue={store?.storeName || ''} className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <label className="block font-semibold">
          Số điện thoại hotline *
          <input required name="phone" defaultValue={store?.phone || ''} className="mt-1 w-full rounded-xl border p-2.5" />
        </label>
        <label className="block font-semibold">
          Địa chỉ đầy đủ *
          <textarea required name="address" defaultValue={store?.address || ''} className="mt-1 w-full rounded-xl border p-2.5" rows={2} />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2 font-semibold">
            Hủy
          </button>
          <button className="rounded-xl bg-[#6f4e37] px-5 py-2 font-bold text-white">Lưu Chi Nhánh</button>
        </div>
      </form>
    </div>
  );
}
