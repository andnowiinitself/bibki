"use client";

// React Context авторизации: текущий пользователь, login/logout/register.
// При монтировании проверяет session_id в localStorage и вызывает getMe().

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import * as api from "@/lib/api";
import type { User } from "@/types";

interface AuthContextValue {
  user: User | null;
  /** true, пока идёт начальная проверка сессии */
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
  register: (payload: {
    email: string;
    password: string;
    startup_name: string;
    description: string;
    industry: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Провайдер авторизации — оборачивает всё приложение в layout.tsx. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    /** Восстанавливает сессию при загрузке страницы. */
    async function restoreSession(): Promise<void> {
      const sessionId = api.getSessionId();
      if (!sessionId) {
        setLoading(false);
        return;
      }
      try {
        const me = await api.getMe();
        setUser(me);
      } catch {
        api.setSessionId(null); // протухшая сессия
      } finally {
        setLoading(false);
      }
    }
    void restoreSession();
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const res = await api.login(email, password);
    api.setSessionId(res.session_id);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback((): void => {
    api.setSessionId(null);
    setUser(null);
  }, []);

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      startup_name: string;
      description: string;
      industry: string;
    }): Promise<void> => {
      await api.register(payload); // регистрация без автовхода — заявка на модерацию
    },
    [],
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Хук доступа к контексту авторизации. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth должен вызываться внутри <AuthProvider>");
  return ctx;
}
