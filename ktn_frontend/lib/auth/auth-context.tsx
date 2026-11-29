"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiFetch } from "@/lib/api/client";

export type KitchenPortalState = "kitchen" | "counter" | "admin";

export interface StaffAuthUser {
  id: string;
  institutional_id: string;
  name: string;
  email: string;
  role: "kitchen" | "counter" | "admin" | "student" | "faculty";
  department: string;
  portal_state: KitchenPortalState | "user";
}

interface KitchenAuthContextValue {
  user: StaffAuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (
    identifier: string,
    password: string,
    portalState: KitchenPortalState
  ) => Promise<StaffAuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const KitchenAuthContext = createContext<KitchenAuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StaffAuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiFetch<StaffAuthUser>("/api/v1/auth/me");
      if (me.role === "student" || me.role === "faculty") {
        setUser(null);
      } else {
        setUser(me);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<StaffAuthUser>("/api/v1/auth/me")
      .then((me) => {
        if (!active) return;
        setUser(me.role === "student" || me.role === "faculty" ? null : me);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (
      identifier: string,
      password: string,
      portalState: KitchenPortalState
    ) => {
      const res = await apiFetch<{ user: StaffAuthUser }>(
        "/api/v1/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            identifier,
            password,
            portal_state: portalState,
          }),
        }
      );
      setUser(res.user);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch<{ message: string }>("/api/v1/auth/logout", {
        method: "POST",
      });
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <KitchenAuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </KitchenAuthContext.Provider>
  );
}

export function useKitchenAuth() {
  const ctx = useContext(KitchenAuthContext);
  if (!ctx) {
    throw new Error("useKitchenAuth must be used inside AuthProvider");
  }
  return ctx;
}
