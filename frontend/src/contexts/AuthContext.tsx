import { useEffect, useState, type ReactNode } from 'react';
import api from '../services/api';
import { apiError } from '../services/apiError';
import type { Usuario } from '../types';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    const controller = new AbortController();
    api.get<Usuario>('/auth/profile', { signal: controller.signal })
      .then(response => setUser(response.data))
      .catch(() => {
        if (!controller.signal.aborted) setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const login = async (email: string, senha: string) => {
    try {
      const { data } = await api.post<{ token: string; user: Usuario }>('/auth/login', { email, senha });
      localStorage.setItem('token', data.token);
      localStorage.removeItem('user');
      setToken(data.token);
      setUser(data.user);
    } catch (error) {
      throw new Error(apiError(error, 'Não foi possível fazer login.'));
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
