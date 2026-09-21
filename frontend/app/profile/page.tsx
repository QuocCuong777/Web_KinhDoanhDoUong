'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { changePassword, createAddress, deleteAddress, getAddresses, getProfile, setDefaultAddress, updateAddress, updateProfile } from '@/lib/api';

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

type AddressFormState = {
  receiverName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  street: string;
  isDefault: boolean;
};

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState('');
  const [gender, setGender] = useState('other');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [addressForm, setAddressForm] = useState<AddressFormState>({ receiverName: '', phone: '', province: '', district: '', ward: '', street: '', isDefault: false });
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
      .catch(() => setError('Không thể tải hồ sơ'));

    getAddresses(token)
      .then((res) => setAddresses(res))
      .catch(() => setError('Không thể tải địa chỉ'));
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const res = await updateProfile(token, {
        fullName,
        phone,
        gender,
        birthday
      });
      setProfile(res);
      setMessage('Cập nhật hồ sơ thành công');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cập nhật thất bại');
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
    setError('');
    setMessage('');

    try {
      await changePassword(token, passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '' });
      setMessage('Đổi mật khẩu thành công');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại');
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
    setError('');
    setMessage('');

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
      setMessage('Đã lưu địa chỉ thành công');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lưu địa chỉ thất bại');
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
    } catch {
      setError('Không thể đặt địa chỉ mặc định');
    }
  }

  async function handleDelete(addressId: number) {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    try {
      await deleteAddress(token, addressId);
      const refreshed = await getAddresses(token);
      setAddresses(refreshed);
      setMessage('Đã xóa địa chỉ');
    } catch {
      setError('Không thể xóa địa chỉ');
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

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-12 text-[#2e211b]">
        <div className="mx-auto max-w-5xl space-y-6 rounded-[28px] border border-[#e9dccf] bg-[rgba(255,252,248,0.95)] p-8 shadow-[0_24px_70px_rgba(111,78,55,0.1)]">
          <div>
            <h1 className="text-2xl font-bold text-[#2e211b]">Hồ sơ cá nhân</h1>
            <p className="mt-2 text-sm text-[#6b5e55]">Cập nhật thông tin để nhận trải nghiệm tốt hơn.</p>
          </div>

          <div className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6 shadow-[0_16px_50px_rgba(111,78,55,0.06)]">
            <h2 className="text-xl font-semibold text-[#2e211b]">Thông tin cá nhân</h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-sm text-[#6b5e55]">Họ tên</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" required />
            </div>
            <div>
              <label className="mb-1 block text-sm text-[#6b5e55]">Email</label>
              <input value={profile?.email || ''} className="w-full rounded-xl border border-[#e9dccf] bg-[#f8f5f0] px-4 py-3 text-[#6b5e55]" disabled />
            </div>
            <div>
              <label className="mb-1 block text-sm text-[#6b5e55]">Số điện thoại</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm text-[#6b5e55]">Giới tính</label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]">
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                  <option value="other">Khác</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm text-[#6b5e55]">Ngày sinh</label>
                <input type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" />
              </div>
            </div>

            {message && <p className="text-sm text-[#7a9b58]">{message}</p>}
            {error && <p className="text-sm text-red-500">{error}</p>}

            <button type="submit" disabled={loading} className="rounded-full bg-[#6f4e37] px-6 py-3 font-semibold text-[#fffcf8] disabled:opacity-60">
              {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </form>
          </div>

          <div className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6 shadow-[0_16px_50px_rgba(111,78,55,0.06)]">
            <h2 className="text-xl font-semibold text-[#2e211b]">Đổi mật khẩu</h2>
            <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-3">
              <input type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} placeholder="Mật khẩu hiện tại" className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" required />
              <input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} placeholder="Mật khẩu mới" className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" required />
              <button type="submit" disabled={loading} className="rounded-full bg-[#6f4e37] px-6 py-3 font-semibold text-[#fffcf8] disabled:opacity-60">
                {loading ? 'Đang xử lý...' : 'Đổi mật khẩu'}
              </button>
            </form>
          </div>

          <div className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6 shadow-[0_16px_50px_rgba(111,78,55,0.06)]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-[#2e211b]">Địa chỉ nhận hàng</h2>
                <p className="mt-1 text-sm text-[#6b5e55]">Quản lý địa chỉ để đặt hàng nhanh hơn.</p>
              </div>
            </div>

            <form onSubmit={handleAddressSubmit} className="mt-6 space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <input value={addressForm.receiverName} onChange={(e) => setAddressForm({ ...addressForm, receiverName: e.target.value })} placeholder="Tên người nhận" className="rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" required />
                <input value={addressForm.phone} onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })} placeholder="Số điện thoại" className="rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" required />
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <input value={addressForm.province} onChange={(e) => setAddressForm({ ...addressForm, province: e.target.value })} placeholder="Tỉnh/Thành" className="rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" required />
                <input value={addressForm.district} onChange={(e) => setAddressForm({ ...addressForm, district: e.target.value })} placeholder="Quận/Huyện" className="rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" required />
                <input value={addressForm.ward} onChange={(e) => setAddressForm({ ...addressForm, ward: e.target.value })} placeholder="Phường/Xã" className="rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" required />
              </div>
              <input value={addressForm.street} onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })} placeholder="Số nhà, tên đường" className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" required />
              <label className="flex items-center gap-2 text-sm text-[#6b5e55]">
                <input type="checkbox" checked={addressForm.isDefault} onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })} />
                Đặt làm địa chỉ mặc định
              </label>
              <button type="submit" disabled={loading} className="rounded-full bg-[#6f4e37] px-6 py-3 font-semibold text-[#fffcf8] disabled:opacity-60">
                {addressMode === 'edit' ? 'Cập nhật địa chỉ' : 'Thêm địa chỉ'}
              </button>
            </form>

            <div className="mt-6 space-y-3">
              {addresses.map((address) => (
                <div key={address.addressId} className="rounded-xl border border-[#e9dccf] bg-[#fffcf8] p-4 shadow-[0_12px_28px_rgba(111,78,55,0.06)]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#2e211b]">{address.receiverName}</p>
                      <p className="mt-1 text-sm text-[#6b5e55]">{address.phone}</p>
                      <p className="mt-1 text-sm text-[#6b5e55]">{address.street}, {address.ward}, {address.district}, {address.province}</p>
                      {address.isDefault && <span className="mt-2 inline-block rounded-full bg-[#f1d6b7] px-3 py-1 text-xs text-[#6f4e37]">Mặc định</span>}
                    </div>
                    <div className="flex gap-2">
                      {!address.isDefault && (
                        <button onClick={() => handleSetDefault(address.addressId)} className="rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3 py-2 text-sm text-[#6f4e37]">Đặt mặc định</button>
                      )}
                      <button onClick={() => startEdit(address)} className="rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3 py-2 text-sm text-[#6f4e37]">Sửa</button>
                      <button onClick={() => handleDelete(address.addressId)} className="rounded-full border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-500">Xóa</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
