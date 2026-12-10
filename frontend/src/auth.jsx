import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, setToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('sm_token')));

  useEffect(() => {
    if (!localStorage.getItem('sm_token')) return;
    api('/auth/me')
      .then(setUser)
      .catch(() => { setToken(null); setUser(null); })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    async login(credentials) {
      const result = await api('/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
      setToken(result.token);
      setUser(result.user);
      return result.user;
    },
    async register(details) {
      const result = await api('/auth/register', { method: 'POST', body: JSON.stringify(details) });
      setToken(result.token);
      setUser(result.user);
      return result.user;
    },
    logout() { setToken(null); setUser(null); },
    updateUser(nextUser) { setUser(nextUser); },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
