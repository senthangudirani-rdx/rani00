export type CartItem = { id: number; quantity: number };
const key = 'rani-cart-v1';
export function readCart(): CartItem[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is CartItem => item && Number.isSafeInteger(item.id) && item.id > 0 && Number.isFinite(item.quantity) && item.quantity > 0).slice(0, 50);
  } catch { return []; }
}
export function writeCart(items: CartItem[]) {
  localStorage.setItem(key, JSON.stringify(items));
  window.dispatchEvent(new Event('rani-cart'));
}
export function addToCart(id: number, quantity: number) {
  const items = readCart();
  const existing = items.find(item => item.id === id);
  if (existing) existing.quantity += quantity;
  else items.push({ id, quantity });
  writeCart(items);
}
