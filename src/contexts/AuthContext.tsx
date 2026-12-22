import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { invalidateSubscriptionCache } from "../hooks/useSubscription";
import { api } from "../services/api";
import { getStoredUser, type AuthUser } from "../types/auth";

export const AUTH_USER_UPDATED_EVENT = "authUserUpdated";

interface AuthContextValue {
  user: AuthUser | null;
  isAdmin: boolean;
  isEmployee: boolean;
  isSuperAdmin: boolean;
  refreshUser: () => void;
  setAuthUser: (next: AuthUser | null) => void;
  updateUser: (patch: Partial<AuthUser>) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function notifyAuthUserUpdated() {
  window.dispatchEvent(new Event(AUTH_USER_UPDATED_EVENT));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());

  const refreshUser = useCallback(() => {
    setUser(getStoredUser());
  }, []);

  const setAuthUser = useCallback((next: AuthUser | null) => {
    if (next) {
      localStorage.setItem("user", JSON.stringify(next));
      if (next.shopName) {
        localStorage.setItem("shopName", next.shopName);
      }
    } else {
      localStorage.removeItem("user");
      localStorage.removeItem("shopLogo");
      localStorage.removeItem("shopName");
    }
    localStorage.removeItem("token");
    setUser(next);
  }, []);

  const updateUser = useCallback((patch: Partial<AuthUser>) => {
    setUser((prev) => {
      const base = prev ?? getStoredUser();
      if (!base) return null;
      const next = { ...base, ...patch };
      localStorage.setItem("user", JSON.stringify(next));
      return next;
    });
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // On nettoie toujours l'état local même si le serveur est injoignable
    }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("shopLogo");
    localStorage.removeItem("shopName");
    try {
      sessionStorage.removeItem("jokko_shop_list_cache");
    } catch {
      // Ignore storage errors
    }
    invalidateSubscriptionCache();
    setUser(null);
  }, []);

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    window.addEventListener("storage", sync);
    window.addEventListener(AUTH_USER_UPDATED_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(AUTH_USER_UPDATED_EVENT, sync);
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin: user?.role === "ADMIN",
      isEmployee: user?.role === "EMPLOYEE",
      isSuperAdmin: user?.role === "SUPER_ADMIN",
      refreshUser,
      setAuthUser,
      updateUser,
      logout,
    }),
    [user, refreshUser, setAuthUser, updateUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (ctx) return ctx;
  // Fallback sûr si un composant est rendu hors AuthProvider
  const user = getStoredUser();
  return {
    user,
    isAdmin: user?.role === "ADMIN",
    isEmployee: user?.role === "EMPLOYEE",
    isSuperAdmin: user?.role === "SUPER_ADMIN",
    refreshUser: () => undefined,
    setAuthUser: () => undefined,
    updateUser: () => undefined,
    logout: async () => undefined,
  };
}
