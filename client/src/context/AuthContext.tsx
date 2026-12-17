'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, TOKEN_KEY } from '@/lib/api';
import type { User } from '@/lib/types';

interface RegisterData {
  name: string;
  email: string;
  phone: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  /** true სანამ ვამოწმებთ, შესულია თუ არა მომხმარებელი */
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: RegisterData) => Promise<User>;
  logout: () => void;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // გვერდის ჩატვირთვისას: თუ ტოკენი გვაქვს, ვამოწმებთ მომხმარებელს
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    const request = token
      ? api.get<{ user: User }>('/auth/me').then((res) => res.data.user)
      : Promise.resolve(null);
    request
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const saveSession = (token: string, user: User) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(user);
    return user;
  };

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
    return saveSession(res.data.token, res.data.user);
  }, []);

  const register = useCallback(async (data: RegisterData) => {
    const res = await api.post<{ token: string; user: User }>('/auth/register', data);
    return saveSession(res.data.token, res.data.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
