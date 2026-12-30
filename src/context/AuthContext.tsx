/** Authentication state backed by Supabase Auth and SecureStore. */

import { onUnauthorized } from '@/services/apiClient';
import type { AuthUser } from '@/services/authService';
import * as authService from '@/services/authService';
import {
  deleteAccessToken,
  deleteUserData,
  getAccessToken,
  getRefreshToken,
  getUserData,
  saveAccessToken,
  saveRefreshToken,
  saveUserData,
  deleteRefreshToken,
} from '@/utils/secureStore';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  nim: string;
  email: string;
  isNIMVerified: boolean;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export type LoginResult =
  | { success: true; user: User; token: string }
  | { success: false; error: string };

export type RegisterResult =
  | { success: true; user: User; token: string }
  | { success: false; error: string };

export interface RegisterParams {
  name: string;
  nim: string;
  email: string;
  password: string;
}

interface AuthContextValue extends AuthState {
  /**
   * Login menggunakan email dan password.
   * Validasi lokal dilakukan di authService.validateLoginInput().
   */
  login: (email: string, password: string) => Promise<LoginResult>;
  /**
   * Registrasi akun baru. Setelah berhasil, langsung login otomatis.
   * Validasi lokal dilakukan di authService.validateRegisterInput().
   */
  register: (params: RegisterParams) => Promise<RegisterResult>;
  /** Hapus token dari SecureStore dan reset state ke unauthenticated */
  logout: () => Promise<void>;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mapAuthUser(authUser: AuthUser): User {
  return {
    id: authUser.id,
    name: authUser.name,
    email: authUser.email,
    nim: authUser.nim,
    isNIMVerified: authUser.isNIMVerified,
  };
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
  });

  // Restore the Supabase access token and its cached profile.
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        let token = await getAccessToken();
        let stored = await getUserData();

        if ((!token || token.startsWith('local:')) && isMounted) {
          const refreshToken = await getRefreshToken();
          if (refreshToken) {
            const refreshed = await authService.refreshSession(refreshToken);
            token = refreshed.accessToken;
            await saveAccessToken(token);
            if (refreshed.refreshToken) {
              await saveRefreshToken(refreshed.refreshToken);
            }
            stored = mapAuthUser(refreshed.user);
            await saveUserData(stored);
          }
        }

        if (token && !token.startsWith('local:') && isMounted) {
          setState({
            user: stored
              ? mapAuthUser({
                  ...stored,
                  isNIMVerified: stored.isNIMVerified ?? false,
                })
              : null,
            token,
            isLoading: false,
            isAuthenticated: true,
          });
          return;
        }
      } catch (error) {
        if (__DEV__) {
          console.error('[AuthContext] Gagal memulihkan sesi:', error);
        }
      }

      if (isMounted) {
        setState({
          user: null,
          token: null,
          isLoading: false,
          isAuthenticated: false,
        });
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  // ─── Login ─────────────────────────────────────────────────────────────────
  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      // Validate before sending credentials to Supabase.
      const validationError = authService.validateLoginInput(email, password);
      if (validationError) {
        return { success: false, error: validationError.message };
      }

      try {
        const payload = await authService.login(email, password);
        await saveAccessToken(payload.accessToken);
        if (payload.refreshToken) {
          await saveRefreshToken(payload.refreshToken);
        } else {
          await deleteRefreshToken();
        }

        const user = mapAuthUser(payload.user);
        await saveUserData(user);
        setState({
          user,
          token: payload.accessToken,
          isLoading: false,
          isAuthenticated: true,
        });

        return { success: true, user, token: payload.accessToken };
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Terjadi kesalahan jaringan. Coba lagi.';
        return { success: false, error: message };
      }
    },
    [],
  );

  // ─── Register ──────────────────────────────────────────────────────────────
  const register = useCallback(
    async (params: RegisterParams): Promise<RegisterResult> => {
      const { name, nim, email, password } = params;

      // Validate before sending registration details to Supabase.
      const validationError = authService.validateRegisterInput(
        name,
        nim,
        email,
        password,
        password, // halaman sudah validasi confirmPassword sebelum memanggil ini
      );
      if (validationError) {
        return { success: false, error: validationError.message };
      }

      try {
        const payload = await authService.register(name, nim, email, password);
        await saveAccessToken(payload.accessToken);
        if (payload.refreshToken) {
          await saveRefreshToken(payload.refreshToken);
        } else {
          await deleteRefreshToken();
        }

        const user = mapAuthUser(payload.user);
        await saveUserData(user);

        setState({
          user,
          token: payload.accessToken,
          isLoading: false,
          isAuthenticated: true,
        });

        return { success: true, user, token: payload.accessToken };
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Terjadi kesalahan jaringan. Coba lagi.';
        return { success: false, error: message };
      }
    },
    [],
  );

  // ─── Logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      await deleteAccessToken();
      await deleteRefreshToken();
      // Hapus data profil user dari SecureStore
      await deleteUserData();
    } catch (error) {
      if (__DEV__) {
        console.error('[AuthContext] Gagal logout:', error);
      }
    } finally {
      setState({
        user: null,
        token: null,
        isLoading: false,
        isAuthenticated: false,
      });
    }
  }, []);

  useEffect(
    () =>
      onUnauthorized(() => {
        setState({
          user: null,
          token: null,
          isLoading: false,
          isAuthenticated: false,
        });
      }),
    [],
  );

  // Dihafal supaya konsumen Context hanya dirender ulang saat isinya benar-benar berubah
  const authValue = useMemo(
    () => ({ ...state, login, register, logout }),
    [state, login, register, logout],
  );

  return (
    <AuthContext.Provider value={authValue}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  }
  return ctx;
}