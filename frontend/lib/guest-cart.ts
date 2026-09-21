import type { Cart, CartItem } from './types';

const GUEST_CART_KEY = 'guestCart';

export interface GuestCartItemInput {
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
}

function newLocalId() {
  return `guest-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function calcLineTotal(item: Omit<GuestCartItemInput, 'quantity'> & { quantity: number }) {
  const toppingsTotal = item.toppings.reduce((sum, t) => sum + t.price * t.quantity, 0);
  return (item.unitPrice + toppingsTotal / item.quantity) * item.quantity;
}

function readRaw(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeRaw(items: CartItem[]) {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
}

export function getGuestCart(): Cart {
  const items = readRaw();
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  return { cartId: 0, items, subtotal };
}

function isIdenticalItem(a: CartItem, b: GuestCartItemInput) {
  if (a.variantId !== b.variantId) return false;
  if (a.sugarLevel !== b.sugarLevel) return false;
  if (a.iceLevel !== b.iceLevel) return false;
  if (a.note !== b.note) return false;
  if (a.toppings.length !== b.toppings.length) return false;

  const aTops = [...a.toppings].sort((x, y) => x.toppingId - y.toppingId);
  const bTops = [...b.toppings].sort((x, y) => x.toppingId - y.toppingId);
  
  for (let i = 0; i < aTops.length; i++) {
    if (aTops[i].toppingId !== bTops[i].toppingId) return false;
    if (aTops[i].quantity !== bTops[i].quantity) return false;
  }
  return true;
}

export function addGuestCartItem(input: GuestCartItemInput): Cart {
  const items = readRaw();
  
  const existingIndex = items.findIndex((item) => isIdenticalItem(item, input));
  
  if (existingIndex >= 0) {
    items[existingIndex].quantity += input.quantity;
    items[existingIndex].lineTotal = calcLineTotal({
      ...items[existingIndex],
      quantity: items[existingIndex].quantity
    });
  } else {
    const lineTotal = calcLineTotal(input);
    items.push({
      cartItemId: 0,
      localId: newLocalId(),
      variantId: input.variantId,
      productId: input.productId,
      productName: input.productName,
      thumbnail: input.thumbnail,
      size: input.size,
      unitPrice: input.unitPrice,
      quantity: input.quantity,
      sugarLevel: input.sugarLevel,
      iceLevel: input.iceLevel,
      note: input.note,
      toppings: input.toppings,
      lineTotal
    });
  }
  
  writeRaw(items);
  return getGuestCart();
}

export function updateGuestCartItem(localId: string, quantity: number): Cart {
  const items = readRaw().map((item) => {
    if (item.localId !== localId) return item;
    const updated = { ...item, quantity };
    return { ...updated, lineTotal: calcLineTotal(updated) };
  });
  writeRaw(items);
  return getGuestCart();
}

export function removeGuestCartItem(localId: string): Cart {
  writeRaw(readRaw().filter((item) => item.localId !== localId));
  return getGuestCart();
}

export function clearGuestCart() {
  localStorage.removeItem(GUEST_CART_KEY);
}

export function guestCartToOrderItems(cart: Cart) {
  return cart.items.map((item) => ({
    variantId: item.variantId,
    quantity: item.quantity,
    sugarLevel: item.sugarLevel ?? undefined,
    iceLevel: item.iceLevel ?? undefined,
    note: item.note ?? undefined,
    toppings: item.toppings.map((t) => ({ toppingId: t.toppingId, quantity: t.quantity }))
  }));
}

export function getGuestCartCount(): number {
  return readRaw().reduce((sum, item) => sum + item.quantity, 0);
}
