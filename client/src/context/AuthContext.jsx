import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokens } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokens.user()));

  const logout = useCallback(() => {
    tokens.setUser(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!tokens.user()) return;
    api.get('/auth/me')
      .then(setUser)
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [logout]);

  useEffect(() => {
    const onUnauthorized = (e) => { if (e.detail === 'user' && tokens.user()) logout(); };
    window.addEventListener('gfm:unauthorized', onUnauthorized);
    return () => window.removeEventListener('gfm:unauthorized', onUnauthorized);
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const { user: u, token } = await api.post('/auth/login', { email, password }, { auth: null });
    tokens.setUser(token);
    setUser(u);
    return u;
  }, []);

  const register = useCallback(async (payload) => {
    const { user: u, token } = await api.post('/auth/register', payload, { auth: null });
    tokens.setUser(token);
    setUser(u);
    return u;
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, setUser }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
