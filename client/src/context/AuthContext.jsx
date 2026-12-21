import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/endpoints';
import { getAccessToken, setAccessToken, setAuthExpiredHandler } from '../api/client';
import { connectSocket } from '../lib/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  // Restore the session on first load using the httpOnly refresh cookie.
  useEffect(() => {
    let active = true;
    setAuthExpiredHandler(() => {
      setUser(null);
    });

    (async () => {
      try {
        const session = await authApi.refresh();
        if (!active) return;
        setAccessToken(session.accessToken);
        setUser(session.user);
      } catch {
        if (!active) return;
        setAccessToken(null);
        setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Keep the socket authenticated as the session changes (guests get inventory events too).
  useEffect(() => {
    connectSocket(getAccessToken());
  }, [user]);

  const login = useCallback(
    async (credentials) => {
      const data = await authApi.login(credentials);
      setAccessToken(data.accessToken);
      queryClient.clear();
      setUser(data.user);
      return data.user;
    },
    [queryClient]
  );

  const register = useCallback(
    async (payload) => {
      const data = await authApi.register(payload);
      setAccessToken(data.accessToken);
      queryClient.clear();
      setUser(data.user);
      return data.user;
    },
    [queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      queryClient.clear();
      setUser(null);
    }
  }, [queryClient]);

  /** Replaces the cached user after profile / address updates. */
  const applyUser = useCallback((nextUser) => {
    if (nextUser) setUser(nextUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      applyUser,
    }),
    [user, loading, login, register, logout, applyUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider');
  return context;
}
