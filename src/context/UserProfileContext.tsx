/**
 * UserProfileContext.tsx — Global State Profil & Tema Pengguna KampusMarket
 *
 * Task 01: Satu sumber kebenaran untuk `displayName`, `themeMode`, dan `isHydrated`.
 * Task 02: Persistensi ke AsyncStorage dengan kunci per pengguna (`profile:{userId}`),
 *          hydration saat login, auto-save saat state berubah, dan reset memori saat logout.
 * Task 03: Integrasi satu listener `useAppLifecycle` di level provider untuk flush
 *          saat masuk background dan verifikasi sesi SecureStore saat kembali ke active.
 *
 * Keamanan:
 *  - TIDAK menyimpan token, password, atau data sensitif di AsyncStorage.
 *  - `console.log` hanya berjalan di mode `__DEV__`, dan tidak pernah mencetak token.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { type AppStateStatus } from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { useAppLifecycle } from '@/hooks/useAppLifecycle';
import { getAccessToken } from '@/utils/secureStore';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ThemeMode = 'terang' | 'gelap';

interface StoredProfileData {
  displayName?: unknown;
  themeMode?: unknown;
}

export interface UserProfileContextValue {
  displayName: string;
  themeMode: ThemeMode;
  isHydrated: boolean;
  setDisplayName: (name: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  appState: AppStateStatus;
  backgroundCount: number;
  lastActiveAt: string | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DEFAULT_DISPLAY_NAME = 'Mahasiswa';
const DEFAULT_THEME_MODE: ThemeMode = 'terang';

function getProfileStorageKey(userId: string): string {
  return `profile:${userId}`;
}

function getFallbackName(userName?: string | null): string {
  const trimmed = userName?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_DISPLAY_NAME;
}

async function saveProfileToStorage(
  userId: string,
  displayName: string,
  themeMode: ThemeMode
): Promise<void> {
  try {
    const key = getProfileStorageKey(userId);
    await AsyncStorage.setItem(
      key,
      JSON.stringify({ displayName, themeMode })
    );
  } catch (err) {
    if (__DEV__) {
      console.log('[UserProfile] Gagal menyimpan profil ke AsyncStorage:', err);
    }
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

const UserProfileContext = createContext<UserProfileContextValue | null>(null);

export function UserProfileProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const router = useRouter();

  const [displayName, setDisplayNameState] = useState<string>(
    DEFAULT_DISPLAY_NAME
  );
  const [themeMode, setThemeModeState] = useState<ThemeMode>(DEFAULT_THEME_MODE);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // Catat userId yang sudah selesai di-hydrate agar auto-save tidak menimpa data lama
  const hydratedUserIdRef = useRef<string | null>(null);

  // Ref nilai terkini untuk flush saat masuk background
  const latestProfileRef = useRef<{
    userId: string | null;
    displayName: string;
    themeMode: ThemeMode;
    isHydrated: boolean;
  }>({
    userId: null,
    displayName: DEFAULT_DISPLAY_NAME,
    themeMode: DEFAULT_THEME_MODE,
    isHydrated: false,
  });

  useEffect(() => {
    latestProfileRef.current = {
      userId: isAuthenticated && user?.id ? user.id : null,
      displayName,
      themeMode,
      isHydrated,
    };
  }, [isAuthenticated, user?.id, displayName, themeMode, isHydrated]);

  // ── Task 02: Hydration saat auth selesai dimuat / user berubah ────────────
  useEffect(() => {
    if (authLoading) return;

    // Saat logout / belum login: kosongkan state di memori (data per user tetap di storage)
    if (!isAuthenticated || !user?.id) {
      hydratedUserIdRef.current = null;
      setDisplayNameState(DEFAULT_DISPLAY_NAME);
      setThemeModeState(DEFAULT_THEME_MODE);
      setIsHydrated(true);
      return;
    }

    const currentUserId = user.id;
    const fallbackName = getFallbackName(user.name);
    let cancelled = false;

    setIsHydrated(false);

    async function hydrate() {
      let nextName = fallbackName;
      let nextTheme: ThemeMode = DEFAULT_THEME_MODE;

      try {
        const raw = await AsyncStorage.getItem(
          getProfileStorageKey(currentUserId)
        );
        if (raw) {
          const parsed = JSON.parse(raw) as StoredProfileData;
          if (
            typeof parsed.displayName === 'string' &&
            parsed.displayName.trim().length > 0
          ) {
            nextName = parsed.displayName.trim();
          }
          if (parsed.themeMode === 'terang' || parsed.themeMode === 'gelap') {
            nextTheme = parsed.themeMode;
          }
        }
      } catch (err) {
        if (__DEV__) {
          console.log('[UserProfile] Gagal memuat profil dari AsyncStorage:', err);
        }
      }

      if (!cancelled) {
        hydratedUserIdRef.current = currentUserId;
        setDisplayNameState(nextName);
        setThemeModeState(nextTheme);
        setIsHydrated(true);
      }
    }

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, user?.id, user?.name]);

  // ── Task 02: Auto-save setiap displayName atau themeMode berubah ──────────
  useEffect(() => {
    if (!isHydrated || !isAuthenticated || !user?.id) return;
    if (hydratedUserIdRef.current !== user.id) return;

    void saveProfileToStorage(user.id, displayName, themeMode);
  }, [displayName, themeMode, isHydrated, isAuthenticated, user?.id]);

  // ── Task 03: App Lifecycle (satu listener di provider) ────────────────────
  const handleBackground = useCallback(async () => {
    const snap = latestProfileRef.current;
    if (!snap.userId || !snap.isHydrated) return;

    await saveProfileToStorage(snap.userId, snap.displayName, snap.themeMode);
    if (__DEV__) {
      console.log('[UserProfile] Flush profil ke AsyncStorage saat background');
    }
  }, []);

  const handleForeground = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const token = await getAccessToken();
      if (!token) {
        if (__DEV__) {
          console.log('[UserProfile] Sesi hilang saat kembali aktif, mengarahkan ke login');
        }
        await logout();
        router.replace('/(auth)/login' as any);
      } else if (__DEV__) {
        console.log('[UserProfile] Sesi masih aktif saat kembali ke foreground');
      }
    } catch (err) {
      if (__DEV__) {
        console.log('[UserProfile] Gagal memeriksa sesi saat foreground:', err);
      }
    }
  }, [isAuthenticated, logout, router]);

  const { appState, backgroundCount, lastActiveAt } = useAppLifecycle({
    onBackground: handleBackground,
    onForeground: handleForeground,
  });

  // ── Setter publik ─────────────────────────────────────────────────────────
  const setDisplayName = useCallback((name: string) => {
    const trimmed = name.trim();
    if (trimmed.length === 0 || trimmed.length > 40) return;
    setDisplayNameState(trimmed);
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
  }, []);

  // Dihafal supaya konsumen Context hanya dirender ulang bila isinya benar-benar berubah
  const profileValue = useMemo<UserProfileContextValue>(
    () => ({
      displayName,
      themeMode,
      isHydrated,
      setDisplayName,
      setThemeMode,
      appState,
      backgroundCount,
      lastActiveAt,
    }),
    [
      displayName,
      themeMode,
      isHydrated,
      setDisplayName,
      setThemeMode,
      appState,
      backgroundCount,
      lastActiveAt,
    ],
  );

  return (
    <UserProfileContext.Provider value={profileValue}>
      {children}
    </UserProfileContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useUserProfile(): UserProfileContextValue {
  const ctx = useContext(UserProfileContext);
  if (!ctx) {
    throw new Error('useUserProfile harus dipakai di dalam <UserProfileProvider>');
  }
  return ctx;
}