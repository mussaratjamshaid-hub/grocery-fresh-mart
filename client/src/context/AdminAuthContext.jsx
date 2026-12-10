import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokens } from '../api/client';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokens.admin()));

  const logout = useCallback(() => { tokens.setAdmin(null); setAdmin(null); }, []);

  useEffect(() => {
    if (!tokens.admin()) return;
    api.get('/admin/auth/me', { auth: 'admin' }).then(setAdmin).catch(logout).finally(() => setLoading(false));
  }, [logout]);

  useEffect(() => {
    const handler = (e) => { if (e.detail === 'admin' && tokens.admin()) logout(); };
    window.addEventListener('gfm:unauthorized', handler);
    return () => window.removeEventListener('gfm:unauthorized', handler);
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const { admin: a, token } = await api.post('/admin/auth/login', { email, password }, { auth: null });
    tokens.setAdmin(token);
    setAdmin(a);
  }, []);

  const value = useMemo(() => ({ admin, loading, login, logout }), [admin, loading, login, logout]);
  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export const useAdminAuth = () => useContext(AdminAuthContext);
