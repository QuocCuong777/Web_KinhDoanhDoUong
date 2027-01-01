'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Heart,
  MapPin,
  Lock,
  Award,
  Coffee,
  Trash2,
  Pencil,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import Header from '@/components/Header';
import { useConfirm, useToast } from '@/components/Providers';
import {
  changePassword,
  createAddress,
  deleteAddress,
  getAddresses,
  getMyFavorites,
  getProfile,
  setDefaultAddress,
  toggleFavorite,
  updateAddress,
  updateProfile
} from '@/lib/api';
import { formatImageUrl } from '@/lib/format';

type ProfileUser = {
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  gender: string | null;
  birthday: string | null;
  totalPoint: number;
  role: string;
};

type FavoriteItem = {
  favoriteId: number;
  productId: number;
  name: string;
  slug: string;
  thumbnail: string | null;
  description: string | null;
};

type AddressFormState = {
  receiverName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  street: string;
  isDefault: boolean;
};

type TabKey = 'info' | 'favorites' | 'addresses' | 'password';

export default function ProfilePage() {
  const router = useRouter();
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const [activeTab, setActiveTab] = useState<TabKey>('info');
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState('');
  const [gender, setGender] = useState('other');
  const [loading, setLoading] = useState(false);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [addressForm, setAddressForm] = useState<AddressFormState>({
    receiverName: '',
    phone: '',
    province: '',
    district: '',
    ward: '',
    street: '',
    isDefault: false
  });
  const [addressMode, setAddressMode] = useState<'create' | 'edit'>('create');
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }

    getProfile(token)
      .then((res) => {
        setProfile(res);
        setFullName(res.fullName || '');
        setPhone(res.phone || '');
        setBirthday(res.birthday || '');
        setGender(res.gender || 'other');
      })
      .catch(() => toast('Không thể tải hồ sơ cá nhân', 'error'));

    getAddresses(token)
      .then((res) => setAddresses(res))
      .catch(() => undefined);

    getMyFavorites(token)
      .then((res) => setFavorites(res))
      .catch(() => undefined);
  }, [router, toast]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }
    setLoading(true);
    try {
      const res = await updateProfile(token, { fullName, phone, gender, birthday });
      setProfile(res);
      localStorage.setItem('user', JSON.stringify(res));
      toast('Cập nhật hồ sơ thành công!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Cập nhật thất bại', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }
    setLoading(true);
    try {
      await changePassword(token, passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '' });
      toast('Đổi mật khẩu thành công!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddressSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }
    setLoading(true);
    try {
      if (addressMode === 'edit' && editingAddressId) {
        await updateAddress(token, editingAddressId, addressForm);
      } else {
        await createAddress(token, addressForm);
      }
      const refreshed = await getAddresses(token);
      setAddresses(refreshed);
      setAddressForm({ receiverName: '', phone: '', province: '', district: '', ward: '', street: '', isDefault: false });
      setAddressMode('create');
      setEditingAddressId(null);
      toast('Đã lưu địa chỉ giao hàng!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lưu địa chỉ thất bại', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleSetDefault(addressId: number) {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    try {
      await setDefaultAddress(token, addressId);
      const refreshed = await getAddresses(token);
      setAddresses(refreshed);
      toast('Đã đặt làm địa chỉ mặc định', 'success');
    } catch {
      toast('Không thể đặt địa chỉ mặc định', 'error');
    }
  }

  async function handleDelete(addressId: number) {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    const ok = await confirm({
      title: 'Xóa địa chỉ này?',
      description: 'Địa chỉ sẽ bị xóa khỏi sổ địa chỉ của bạn.',
      confirmText: 'Xóa',
      danger: true
    });
    if (!ok) return;
    try {
      await deleteAddress(token, addressId);
      const refreshed = await getAddresses(token);
      setAddresses(refreshed);
      toast('Đã xóa địa chỉ', 'info');
    } catch {
      toast('Không thể xóa địa chỉ', 'error');
    }
  }

  async function handleRemoveFavorite(productId: number) {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    try {
      await toggleFavorite(token, productId);
      setFavorites((prev) => prev.filter((f) => f.productId !== productId));
      toast('Đã bỏ khỏi danh sách yêu thích', 'info');
    } catch {
      toast('Không thể cập nhật yêu thích', 'error');
    }
  }

  function startEdit(address: any) {
    setAddressMode('edit');
    setEditingAddressId(address.addressId);
    setAddressForm({
      receiverName: address.receiverName,
      phone: address.phone,
      province: address.province,
      district: address.district,
      ward: address.ward,
      street: address.street,
      isDefault: address.isDefault
    });
  }

  const tabs: { key: TabKey; label: string; Icon: typeof User; count?: number }[] = [
    { key: 'info', label: 'Thông tin', Icon: User },
    { key: 'favorites', label: 'Yêu thích', Icon: Heart, count: favorites.length },
    { key: 'addresses', label: 'Địa chỉ', Icon: MapPin, count: addresses.length },
    { key: 'password', label: 'Mật khẩu', Icon: Lock }
  ];

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-10 text-[#2e211b]">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Profile Summary Banner */}
          <div className="flex flex-col justify-between gap-4 rounded-[28px] border border-[#e9dccf] bg-gradient-to-r from-[#3f2a1d] to-[#6f4e37] p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-2xl font-bold backdrop-blur-sm">
                {profile?.fullName?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold">{profile?.fullName || 'Tài khoản'}</h1>
                <p className="text-sm text-white/75">{profile?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-white/12 px-5 py-3 backdrop-blur-sm">
              <Award className="h-7 w-7 text-[#f4a261]" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-white/70">Điểm tích lũy</p>
                <p className="text-xl font-extrabold text-[#f4a261]">{profile?.totalPoint ?? 0} điểm</p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {tabs.map(({ key, label, Icon, count }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  activeTab === key
                    ? 'bg-[#6f4e37] text-white shadow-sm'
                    : 'border border-[#e9dccf] bg-white text-[#6b5e55] hover:bg-[#f8f5f0]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {typeof count === 'number' && count > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      activeTab === key ? 'bg-white/20 text-white' : 'bg-[#f4ece3] text-[#6f4e37]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* TAB 1: INFO */}
          {activeTab === 'info' && (
            <div className="rounded-[28px] border border-[#e9dccf] bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-bold text-[#2e211b]">Thông tin cá nhân</h2>
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">Họ tên</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-sm text-[#2e211b] outline-none focus:border-[#d97745]"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">Email</label>
                  <input
                    value={profile?.email || ''}
                    className="w-full rounded-xl border border-[#e9dccf] bg-[#f8f5f0] px-4 py-3 text-sm text-[#6b5e55]"
                    disabled
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">Số điện thoại</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-sm text-[#2e211b] outline-none focus:border-[#d97745]"
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">Giới tính</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-sm text-[#2e211b]"
                    >
                      <option value="male">Nam</option>
                      <option value="female">Nữ</option>
                      <option value="other">Khác</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">Ngày sinh</label>
                    <input
                      type="date"
                      value={birthday}
                      onChange={(e) => setBirthday(e.target.value)}
                      className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-sm text-[#2e211b]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-full bg-[#6f4e37] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#c08a4b] disabled:opacity-60"
                >
                  {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: FAVORITES */}
          {activeTab === 'favorites' && (
            <div className="rounded-[28px] border border-[#e9dccf] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-[#2e211b]">Món yêu thích của bạn</h2>
                  <p className="mt-1 text-sm text-[#8c7a6b]">Lưu lại những ly nước bạn thích để đặt lại thật nhanh.</p>
                </div>
              </div>

              {favorites.length === 0 ? (
                <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-[#e9dccf] bg-[#faf6f2] py-12 text-center">
                  <Heart className="h-10 w-10 text-[#d97745]/40" />
                  <p className="mt-3 text-sm font-semibold text-[#6b5e55]">Bạn chưa lưu món yêu thích nào.</p>
                  <Link
                    href="/#menu"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#6f4e37] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#c08a4b]"
                  >
                    Khám phá thực đơn
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {favorites.map((fav) => (
                    <div
                      key={fav.favoriteId}
                      className="flex items-center gap-4 rounded-2xl border border-[#e9dccf] bg-[#fffcf8] p-4 transition hover:border-[#d97745]/40"
                    >
                      <Link
                        href={`/products/${fav.slug}`}
                        className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#faf6f2] text-[#c08a4b]"
                      >
                        {fav.thumbnail ? (
                          <img
                            src={formatImageUrl(fav.thumbnail)}
                            alt={fav.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Coffee className="h-6 w-6" />
                        )}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/products/${fav.slug}`}
                          className="line-clamp-1 text-sm font-bold text-[#2e211b] hover:text-[#d97745]"
                        >
                          {fav.name}
                        </Link>
                        {fav.description && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-[#8c7a6b]">{fav.description}</p>
                        )}
                        <Link
                          href={`/products/${fav.slug}`}
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#d97745] hover:underline"
                        >
                          Đặt ngay <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFavorite(fav.productId)}
                        title="Bỏ yêu thích"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-500 transition hover:bg-rose-100"
                      >
                        <Heart className="h-4 w-4 fill-rose-500" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ADDRESSES */}
          {activeTab === 'addresses' && (
            <div className="rounded-[28px] border border-[#e9dccf] bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-bold text-[#2e211b]">Địa chỉ nhận hàng</h2>
              <p className="mt-1 text-sm text-[#8c7a6b]">Quản lý địa chỉ để đặt hàng nhanh hơn.</p>

              <form onSubmit={handleAddressSubmit} className="mt-6 space-y-3 rounded-2xl border border-[#f0e6d8] bg-[#faf6f2] p-5">
                <div className="grid gap-3 md:grid-cols-2">
                  <input
                    value={addressForm.receiverName}
                    onChange={(e) => setAddressForm({ ...addressForm, receiverName: e.target.value })}
                    placeholder="Tên người nhận"
                    className="rounded-xl border border-[#e9dccf] bg-white px-4 py-3 text-sm text-[#2e211b]"
                    required
                  />
                  <input
                    value={addressForm.phone}
                    onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                    placeholder="Số điện thoại"
                    className="rounded-xl border border-[#e9dccf] bg-white px-4 py-3 text-sm text-[#2e211b]"
                    required
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  <input
                    value={addressForm.province}
                    onChange={(e) => setAddressForm({ ...addressForm, province: e.target.value })}
                    placeholder="Tỉnh/Thành"
                    className="rounded-xl border border-[#e9dccf] bg-white px-4 py-3 text-sm text-[#2e211b]"
                    required
                  />
                  <input
                    value={addressForm.district}
                    onChange={(e) => setAddressForm({ ...addressForm, district: e.target.value })}
                    placeholder="Quận/Huyện"
                    className="rounded-xl border border-[#e9dccf] bg-white px-4 py-3 text-sm text-[#2e211b]"
                    required
                  />
                  <input
                    value={addressForm.ward}
                    onChange={(e) => setAddressForm({ ...addressForm, ward: e.target.value })}
                    placeholder="Phường/Xã"
                    className="rounded-xl border border-[#e9dccf] bg-white px-4 py-3 text-sm text-[#2e211b]"
                    required
                  />
                </div>
                <input
                  value={addressForm.street}
                  onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                  placeholder="Số nhà, tên đường"
                  className="w-full rounded-xl border border-[#e9dccf] bg-white px-4 py-3 text-sm text-[#2e211b]"
                  required
                />
                <label className="flex items-center gap-2 text-sm text-[#6b5e55]">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                  />
                  Đặt làm địa chỉ mặc định
                </label>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-full bg-[#6f4e37] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#c08a4b] disabled:opacity-60"
                  >
                    {addressMode === 'edit' ? 'Cập nhật địa chỉ' : 'Thêm địa chỉ mới'}
                  </button>
                  {addressMode === 'edit' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddressMode('create');
                        setEditingAddressId(null);
                        setAddressForm({ receiverName: '', phone: '', province: '', district: '', ward: '', street: '', isDefault: false });
                      }}
                      className="rounded-full border border-[#e9dccf] bg-white px-5 py-2.5 text-sm font-semibold text-[#6b5e55]"
                    >
                      Hủy sửa
                    </button>
                  )}
                </div>
              </form>

              <div className="mt-6 space-y-3">
                {addresses.map((address) => (
                  <div
                    key={address.addressId}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e9dccf] bg-[#fffcf8] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-[#2e211b]">{address.receiverName}</p>
                        {address.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#f1d6b7] px-2.5 py-0.5 text-[11px] font-bold text-[#6f4e37]">
                            <CheckCircle2 className="h-3 w-3" />
                            Mặc định
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-[#6b5e55]">{address.phone}</p>
                      <p className="mt-0.5 text-sm text-[#8c7a6b]">
                        {address.street}, {address.ward}, {address.district}, {address.province}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!address.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleSetDefault(address.addressId)}
                          className="rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3.5 py-1.5 text-xs font-semibold text-[#6f4e37] hover:bg-[#efe1c7]"
                        >
                          Đặt mặc định
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEdit(address)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#e9dccf] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#6f4e37] hover:bg-[#f8f5f0]"
                      >
                        <Pencil className="h-3 w-3" />
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(address.addressId)}
                        className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3 w-3" />
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: PASSWORD */}
          {activeTab === 'password' && (
            <div className="rounded-[28px] border border-[#e9dccf] bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-bold text-[#2e211b]">Đổi mật khẩu</h2>
              <p className="mt-1 text-sm text-[#8c7a6b]">Bảo vệ tài khoản của bạn bằng mật khẩu mạnh.</p>
              <form onSubmit={handlePasswordSubmit} className="mt-5 max-w-md space-y-4">
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  placeholder="Mật khẩu hiện tại"
                  className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-sm text-[#2e211b]"
                  required
                />
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                  minLength={6}
                  className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-sm text-[#2e211b]"
                  required
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-full bg-[#6f4e37] px-6 py-3 text-sm font-bold text-white hover:bg-[#c08a4b] disabled:opacity-60"
                >
                  {loading ? 'Đang xử lý...' : 'Đổi mật khẩu'}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
