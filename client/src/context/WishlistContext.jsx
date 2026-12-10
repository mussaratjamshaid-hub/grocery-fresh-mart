import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) return setItems([]);
    setLoading(true);
    try { setItems(await api.get('/wishlist')); } catch { setItems([]); } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const ids = useMemo(() => new Set(items.map((p) => p.id)), [items]);

  const toggle = useCallback(async (product) => {
    if (!user) {
      toast('Please log in to save items to your wishlist', 'error');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    try {
      if (ids.has(product.id)) {
        await api.del(`/wishlist/${product.id}`);
        setItems((list) => list.filter((p) => p.id !== product.id));
        toast(`Removed ${product.name} from wishlist`);
      } else {
        await api.post(`/wishlist/${product.id}`);
        setItems((list) => [product, ...list]);
        toast(`Saved ${product.name} to wishlist`);
      }
    } catch (e) {
      toast(e.message, 'error');
    }
  }, [user, ids, toast, navigate, location.pathname]);

  const value = useMemo(() => ({ items, ids, loading, toggle, refresh }), [items, ids, loading, toggle, refresh]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export const useWishlist = () => useContext(WishlistContext);
