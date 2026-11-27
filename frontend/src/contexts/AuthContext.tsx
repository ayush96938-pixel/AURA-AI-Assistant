"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import api, { User } from "@/lib/api";
import { useRouter } from "next/navigation";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("aura_token");
    if (token) {
      api.setToken(token);
      api
        .getMe()
        .then(setUser)
        .catch(() => {
          api.clearToken();
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.login(email, password);
    api.setToken(res.access_token);
    setUser(res.user);
    localStorage.setItem("aura_user", JSON.stringify(res.user));
    router.push("/dashboard");
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await api.register(name, email, password);
    api.setToken(res.access_token);
    setUser(res.user);
    localStorage.setItem("aura_user", JSON.stringify(res.user));
    router.push("/dashboard");
  };

  const loginWithGoogle = async () => {
    const res = await api.getGoogleAuthUrl();
    window.location.href = res.auth_url;
  };

  const logout = () => {
    api.clearToken();
    setUser(null);
    router.push("/login");
  };

  const refreshUser = async () => {
    const u = await api.getMe();
    setUser(u);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, loginWithGoogle, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
