import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);
const GUEST_KEY = 'gfm_guest_cart';
const EMPTY = { items: [], totals: { subtotal: 0, discount: 0, deliveryFee: 0, total: 0, freeDeliveryThreshold: 3000 }, count: 0 };

const readGuest = () => {
  try { return JSON.parse(localStorage.getItem(GUEST_KEY)) || []; } catch { return []; }
};
const writeGuest = (lines) => localStorage.setItem(GUEST_KEY, JSON.stringify(lines));

/**
 * Guests keep their cart in localStorage (priced by the server's /cart/quote).
 * Logged-in customers keep it in the database; a guest cart is merged on login.
 */
export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const prevUser = useRef(null);

  const quoteGuest = useCallback(async (lines = readGuest()) => {
    if (!lines.length) return setCart(EMPTY);
    const data = await api.post('/cart/quote', { items: lines }, { auth: null });
    // Drop lines for products that no longer exist.
    writeGuest(data.items.map((i) => ({ productId: i.productId, quantity: i.quantity })));
    setCart(data);
  }, []);

  const refresh = useCallback(async () => {
    try {
      if (user) setCart(await api.get('/cart'));
      else await quoteGuest();
    } catch {
      setCart(EMPTY);
    } finally {
      setLoading(false);
    }
  }, [user, quoteGuest]);

  useEffect(() => {
    if (authLoading) return;
    const justLoggedIn = user && !prevUser.current;
    prevUser.current = user;
    if (justLoggedIn && readGuest().length) {
      api.post('/cart/merge', { items: readGuest() })
        .then((data) => { localStorage.removeItem(GUEST_KEY); setCart(data); setLoading(false); })
        .catch(() => refresh());
    } else {
      refresh();
    }
  }, [user, authLoading, refresh]);

  const run = useCallback(async (productId, fn) => {
    setBusyId(productId);
    try { await fn(); return true; } catch (e) { toast(e.message, 'error'); return false; } finally { setBusyId(null); }
  }, [toast]);

  const addItem = useCallback((product, quantity = 1) => run(product.id, async () => {
    if (product.stock < 1) throw new Error(`${product.name} is out of stock`);
    if (user) {
      setCart(await api.post('/cart/items', { productId: product.id, quantity }));
    } else {
      const lines = readGuest();
      const line = lines.find((l) => l.productId === product.id);
      const next = (line?.quantity || 0) + quantity;
      if (next > product.stock) throw new Error(`Only ${product.stock} of ${product.name} available`);
      if (line) line.quantity = Math.min(next, 99); else lines.push({ productId: product.id, quantity });
      writeGuest(lines);
      await quoteGuest(lines);
    }
    toast(`${product.name} added to cart`);
  }), [run, user, quoteGuest, toast]);

  const updateQuantity = useCallback((productId, quantity) => run(productId, async () => {
    if (quantity < 1) return;
    const item = cart.items.find((i) => i.productId === productId);
    if (item && quantity > item.product.stock) throw new Error(`Only ${item.product.stock} available`);
    if (user) {
      setCart(await api.put(`/cart/items/${productId}`, { quantity }));
    } else {
      const lines = readGuest().map((l) => (l.productId === productId ? { ...l, quantity } : l));
      writeGuest(lines);
      await quoteGuest(lines);
    }
  }), [run, user, cart.items, quoteGuest]);

  const removeItem = useCallback((productId) => run(productId, async () => {
    if (user) setCart(await api.del(`/cart/items/${productId}`));
    else {
      const lines = readGuest().filter((l) => l.productId !== productId);
      writeGuest(lines);
      await quoteGuest(lines);
    }
  }), [run, user, quoteGuest]);

  const clear = useCallback(async () => {
    if (user) setCart(await api.del('/cart'));
    else { writeGuest([]); setCart(EMPTY); }
  }, [user]);

  const value = useMemo(() => ({
    cart, loading, busyId, addItem, updateQuantity, removeItem, clear, refresh,
    drawerOpen, openDrawer: () => setDrawerOpen(true), closeDrawer: () => setDrawerOpen(false),
    quantityOf: (id) => cart.items.find((i) => i.productId === id)?.quantity || 0,
  }), [cart, loading, busyId, addItem, updateQuantity, removeItem, clear, refresh, drawerOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
