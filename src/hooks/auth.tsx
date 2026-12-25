import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/utils/api.js";
import { supabase, isSupabaseConfigured } from "@/lib/supabase.js";
import { clearServiceCaches } from "@/services/context.js";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  company: string | null;
  country: string | null;
  active: boolean;
  createdAt: string;
  city: string | null;
  phone: string | null;
  bio: string | null;
  avatarUrl: string | null;
  supplierProfile: {
    id: string;
    companyName: string;
    slug: string;
    verified: boolean;
  } | null;
};

type AuthState = {
  user: CurrentUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const inFlight = useRef<Promise<void> | null>(null);
  const lastUserId = useRef<string | null | undefined>(undefined);

  const applyUser = useCallback((next: CurrentUser | null) => {
    const nextId = next?.id ?? null;
    if (lastUserId.current !== undefined && lastUserId.current !== nextId) {
      queryClient.clear();
      clearServiceCaches();
    }
    lastUserId.current = nextId;
    setUser(next);
  }, [queryClient]);

  const refresh = useCallback(() => {
    if (inFlight.current) return inFlight.current;
    const pending = (async () => {
      try {
        const data = await api.get<{ user: CurrentUser | null }>("/auth/me");
        applyUser(data.user);
      } catch {
        applyUser(null);
      } finally {
        setLoading(false);
      }
    })().finally(() => {
      if (inFlight.current === pending) inFlight.current = null;
    });
    inFlight.current = pending;
    return pending;
  }, [applyUser]);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      void 0;
    }
    queryClient.clear();
    clearServiceCaches();
    lastUserId.current = null;
    setUser(null);
  }, [queryClient]);

  useEffect(() => {
    void refresh();
    if (!isSupabaseConfigured) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
      void refresh();
    });
    return () => data.subscription.unsubscribe();
  }, [refresh]);

  return (
    <AuthContext.Provider value={{ user, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
