import React, { createContext, useContext, useEffect, useState } from "react";
import { apiRequest, getStoredToken, setStoredToken } from "@/services/api";
import { DemoAccount, User } from "@/types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  demoAccounts: DemoAccount[];
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  demoAccounts: [],
  login: async () => undefined,
  logout: async () => undefined,
  hasPermission: () => false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const cached = localStorage.getItem("poshanpulse_user");
    return cached ? (JSON.parse(cached) as User) : null;
  });
  const [loading, setLoading] = useState(true);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    apiRequest<{ accounts: DemoAccount[] }>("/auth/demo-accounts")
      .then((res) => setDemoAccounts(res.accounts))
      .catch(() => undefined);

    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    apiRequest<User>("/auth/me")
      .then((u) => {
        setUser(u);
        localStorage.setItem("poshanpulse_user", JSON.stringify(u));
      })
      .catch(() => {
        if (navigator.onLine) {
          setStoredToken(null);
          localStorage.removeItem("poshanpulse_user");
          setUser(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<{ access_token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.access_token);
    localStorage.setItem("poshanpulse_user", JSON.stringify(res.user));
    setUser(res.user);
  };

  const logout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // ignore if offline
    }
    setStoredToken(null);
    localStorage.removeItem("poshanpulse_user");
    setUser(null);
  };

  const hasPermission = (perm: string) => {
    return Boolean(user?.permissions?.includes(perm));
  };

  return (
    <AuthContext.Provider value={{ user, loading, demoAccounts, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
