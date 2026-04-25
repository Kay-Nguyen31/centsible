import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { setAccessToken, apiFetch } from '~/lib/api';

type AuthUser = {
  id: string;
  name: string;
  email: string;
  income?: number;
  financialGoal?: number;
};

type AuthContextType = {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  refreshAuth: () => Promise<boolean>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);


export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRefreshingRef = useRef(false);

  const clearRefreshTimer = useCallback(() => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  }, []);

  const scheduleRefresh = useCallback(() => {
    clearRefreshTimer();

    const accessTokenExpiry = Number(import.meta.env.VITE_ACCESS_TOKEN_TTL || 900) * 1000;
    // Refresh 5 seconds before token expires, or at least 1 second if token is super short
    const refreshTime = Math.max(1000, accessTokenExpiry - 5000);

    if (refreshTime > 0) {
      refreshTimerRef.current = setTimeout(async () => {
        if (!isRefreshingRef.current) {
          isRefreshingRef.current = true;
          try {
            const res = await fetch('/api/auth/refresh', {
              method: 'POST',
              credentials: 'include',
            });
            if (res.ok) {
              const data = await res.json().catch(() => ({}));
              if (data.success && data.accessToken) {
                setAccessToken(data.accessToken);
                console.log('✅ AuthContext: auto-refreshed token');
              }
            }
            isRefreshingRef.current = false;
            scheduleRefresh();
          } catch (err) {
            console.error('Auto-refresh failed:', err);
            isRefreshingRef.current = false;
          }
        }
      }, refreshTime);
    }
  }, [clearRefreshTimer]);

  const fetchUser = useCallback(async () => {
    try {
      const res = await apiFetch('/api/user');
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    clearRefreshTimer();
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (err) {
      console.error('Logout error:', err);
    }
    setUser(null);
  }, [clearRefreshTimer]);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) {
        return false;
      }
      const data = await res.json();
      if (data.success) {
        await fetchUser();
        scheduleRefresh();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [fetchUser, scheduleRefresh]);

  useEffect(() => {
    async function initAuth() {
      await fetchUser();
      scheduleRefresh();
      setIsLoading(false);
    }
    initAuth();

    return () => {
      clearRefreshTimer();
    };
  }, [fetchUser, scheduleRefresh, clearRefreshTimer]);

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    refreshAuth,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export { AuthContext };