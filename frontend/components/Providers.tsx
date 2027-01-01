'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X, AlertTriangle } from 'lucide-react';
import { addToCart, getCart } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { clearGuestCart, getGuestCart } from '@/lib/guest-cart';

/* ─── Toast Context ────────────────────────────────────────────────────────── */
type ToastType = 'success' | 'error' | 'info';
type ToastItem = { id: number; message: string; type: ToastType };

type ToastContextValue = {
  toast: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

/* ─── Confirm Modal Context ────────────────────────────────────────────────── */
type ConfirmOptions = {
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
};

type ConfirmContextValue = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const ConfirmContext = createContext<ConfirmContextValue>({
  confirm: async () => false
});

export function useConfirm() {
  return useContext(ConfirmContext);
}

/* ─── Cart Context ─────────────────────────────────────────────────────────── */
type CartContextValue = {
  cartCount: number;
  refreshCartCount: () => Promise<void>;
  mergeGuestCartToUser: (token: string) => Promise<void>;
};

const CartContext = createContext<CartContextValue>({
  cartCount: 0,
  refreshCartCount: async () => {},
  mergeGuestCartToUser: async () => {}
});

export function useCart() {
  return useContext(CartContext);
}

/* ─── Combined Providers ───────────────────────────────────────────────────── */
export default function Providers({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
  } | null>(null);
  const [cartCount, setCartCount] = useState(0);

  const toast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const handleConfirmChoice = (accepted: boolean) => {
    if (confirmState) {
      confirmState.resolve(accepted);
      setConfirmState(null);
    }
  };

  const refreshCartCount = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const token = getToken();
    if (token) {
      try {
        const cart = await getCart(token);
        const totalQty = cart.items.reduce((sum, item) => sum + item.quantity, 0);
        setCartCount(totalQty);
        return;
      } catch {
        // Fallback to 0 if token expired or backend offline
        setCartCount(0);
        return;
      }
    }
    const guestCart = getGuestCart();
    const totalQty = guestCart.items.reduce((sum, item) => sum + item.quantity, 0);
    setCartCount(totalQty);
  }, []);

  const mergeGuestCartToUser = useCallback(
    async (token: string) => {
      const guestCart = getGuestCart();
      if (!guestCart.items.length) {
        await refreshCartCount();
        return;
      }
      let mergedCount = 0;
      for (const item of guestCart.items) {
        try {
          await addToCart(token, {
            variantId: item.variantId,
            quantity: item.quantity,
            sugarLevel: item.sugarLevel ?? undefined,
            iceLevel: item.iceLevel ?? undefined,
            note: item.note ?? undefined,
            toppings: item.toppings.map((t) => ({
              toppingId: t.toppingId,
              quantity: t.quantity
            }))
          });
          mergedCount += item.quantity;
        } catch {
          // Ignore individual invalid variant during merge
        }
      }
      clearGuestCart();
      await refreshCartCount();
      if (mergedCount > 0) {
        toast(`Đã đồng bộ ${mergedCount} món từ giỏ vãng lai vào tài khoản!`, 'info');
      }
    },
    [refreshCartCount, toast]
  );

  useEffect(() => {
    refreshCartCount();
    const handleStorage = () => {
      refreshCartCount();
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('cart-updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('cart-updated', handleStorage);
    };
  }, [refreshCartCount]);

  return (
    <ToastContext.Provider value={{ toast }}>
      <ConfirmContext.Provider value={{ confirm }}>
        <CartContext.Provider value={{ cartCount, refreshCartCount, mergeGuestCartToUser }}>
          {children}

          {/* Toast Stack */}
          <div className="pointer-events-none fixed right-5 top-20 z-[100] flex max-w-sm flex-col gap-2.5">
            {toasts.map((item) => (
              <div
                key={item.id}
                className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-xl backdrop-blur-md transition-all animate-fade-in-up ${
                  item.type === 'success'
                    ? 'border-emerald-200 bg-white/95 text-emerald-950'
                    : item.type === 'error'
                      ? 'border-rose-200 bg-white/95 text-rose-950'
                      : 'border-[#e9dccf] bg-white/95 text-[#2e211b]'
                }`}
              >
                {item.type === 'success' && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />}
                {item.type === 'error' && <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />}
                {item.type === 'info' && <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#d97745]" />}
                <p className="flex-1 text-sm font-medium leading-snug">{item.message}</p>
                <button
                  type="button"
                  onClick={() => dismissToast(item.id)}
                  className="text-gray-400 transition hover:text-gray-700"
                  aria-label="Đóng thông báo"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Confirm Modal */}
          {confirmState && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#2e211b]/45 p-4 backdrop-blur-sm animate-fade-in">
              <div className="w-full max-w-md rounded-3xl border border-[#e9dccf] bg-[#fffcf8] p-6 shadow-2xl animate-fade-in-up">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      confirmState.options.danger
                        ? 'bg-rose-100 text-rose-600'
                        : 'bg-[#f8efe2] text-[#d97745]'
                    }`}
                  >
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-[#2e211b]">{confirmState.options.title}</h3>
                    {confirmState.options.description && (
                      <p className="mt-1.5 text-sm leading-relaxed text-[#6b5e55]">
                        {confirmState.options.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-6 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => handleConfirmChoice(false)}
                    className="rounded-full border border-[#e9dccf] bg-white px-5 py-2.5 text-sm font-semibold text-[#6b5e55] transition hover:bg-[#f8f5f0]"
                  >
                    {confirmState.options.cancelText || 'Hủy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmChoice(true)}
                    className={`rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition ${
                      confirmState.options.danger
                        ? 'bg-rose-600 hover:bg-rose-700'
                        : 'bg-[#6f4e37] hover:bg-[#c08a4b]'
                    }`}
                  >
                    {confirmState.options.confirmText || 'Xác nhận'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </CartContext.Provider>
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  );
}
