"use client";

import * as React from "react";
import { api } from "@/lib/api/client";
import type { User } from "@/lib/api/types";

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isRestoring: boolean;
}

interface AuthContextValue extends AuthState {
  setSession: (user: User, accessToken: string) => void;
  updateUser: (user: User) => void;
  logout: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<AuthState>({
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isRestoring: false,
  });

  React.useEffect(() => {
    api.setAuthGateway({
      getAccessToken: () => state.accessToken,
      getRefreshToken: () => null,
      onSessionRefreshed: () => {
        /* Refresh token arrives via httpOnly cookie in M1. */
      },
      onSessionExpired: () => {
        setState({ user: null, accessToken: null, isAuthenticated: false, isRestoring: false });
        api.forgetSession();
      },
    });
  }, [state.accessToken]);

  const setSession = React.useCallback((user: User, accessToken: string) => {
    api.rememberSession();
    setState({ user, accessToken, isAuthenticated: true, isRestoring: false });
  }, []);

  const updateUser = React.useCallback((user: User) => {
    setState((prev) => (prev.user ? { ...prev, user } : prev));
  }, []);

  const logout = React.useCallback(() => {
    api.forgetSession();
    setState({ user: null, accessToken: null, isAuthenticated: false, isRestoring: false });
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({ ...state, setSession, updateUser, logout }),
    [state, setSession, updateUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
