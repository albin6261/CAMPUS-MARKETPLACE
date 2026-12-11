import { createContext, useContext, useEffect, useState } from 'react';
import api, { clearStoredToken, getStoredToken, setStoredToken } from '../api/axios';

const AuthContext = createContext(null);

export const ROLE_DASHBOARD_MAP = {
  ADMIN: '/admin/dashboard',
  BUYER: '/buyer/dashboard',
  SELLER: '/seller/dashboard',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      const token = getStoredToken();
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/me');
        if (active && res.data?.success) {
          setUser(res.data.user);
        } else if (active) {
          clearStoredToken();
          setUser(null);
        }
      } catch {
        if (active) {
          clearStoredToken();
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, []);

  async function login({ identifier, password, selectedRole, rememberMe }) {
    const res = await api.post('/auth/login', {
      identifier,
      password,
      selectedRole,
      rememberMe,
    });

    if (res.data?.success) {
      setStoredToken(res.data.token, selectedRole === 'ADMIN' ? false : Boolean(rememberMe));
      setUser(res.data.user);
    }

    return res.data;
  }

  async function register(payload) {
    const res = await api.post('/auth/register', payload);
    return res.data;
  }

  function logout() {
    clearStoredToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
