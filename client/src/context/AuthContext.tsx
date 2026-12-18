'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, TOKEN_KEY } from '@/lib/api';
import type { User } from '@/lib/types';

interface RegisterData {
  name: string;
  email: string;
  phone: string;
  password: string;
  accountType: 'buyer' | 'owner' | 'agent';
  agencyName?: string;
  licenseNumber?: string;
}

/** შესვლის შედეგი: ან შევიდა (user), ან 2FA კოდი სჭირდება (tempToken) */
export type LoginResult = { user: User } | { tempToken: string };

interface AuthContextValue {
  user: User | null;
  /** true სანამ ვამოწმებთ, შესულია თუ არა მომხმარებელი */
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  register: (data: RegisterData) => Promise<User>;
  /** Google-ის ღილაკიდან მიღებული credential */
  loginWithGoogle: (credential: string) => Promise<LoginResult>;
  /** შესვლის მეორე ნაბიჯი - კოდი Authenticator აპიდან */
  completeTwoFactor: (tempToken: string, code: string) => Promise<User>;
  logout: () => void;
  setUser: (user: User) => void;
}

type AuthResponse = { token: string; user: User } | { twoFactorRequired: true; tempToken: string };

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

  const saveSession = useCallback((token: string, user: User) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(user);
    return user;
  }, []);

  /** სერვერის პასუხი -> შევიდა თუ 2FA სჭირდება */
  const handleAuth = useCallback(
    (data: AuthResponse): LoginResult =>
      'twoFactorRequired' in data ? { tempToken: data.tempToken } : { user: saveSession(data.token, data.user) },
    [saveSession],
  );

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<AuthResponse>('/auth/login', { email, password });
    return handleAuth(res.data);
  }, [handleAuth]);

  const loginWithGoogle = useCallback(async (credential: string) => {
    const res = await api.post<AuthResponse>('/auth/google', { credential });
    return handleAuth(res.data);
  }, [handleAuth]);

  const completeTwoFactor = useCallback(async (tempToken: string, code: string) => {
    const res = await api.post<{ token: string; user: User }>('/auth/2fa/login', { tempToken, code });
    return saveSession(res.data.token, res.data.user);
  }, [saveSession]);

  const register = useCallback(async (data: RegisterData) => {
    const res = await api.post<{ token: string; user: User }>('/auth/register', data);
    return saveSession(res.data.token, res.data.user);
  }, [saveSession]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, loginWithGoogle, completeTwoFactor, logout, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
