/**
 * useAppLifecycle.ts — Hook pemantau siklus hidup aplikasi (AppState)
 *
 * Memasang SATU listener `AppState.addEventListener('change', ...)` di dalam
 * `useEffect` dan melepasnya lewat `subscription.remove()` saat cleanup.
 *
 * Catatan:
 *  - Dipasang di level Provider agar tidak terjadi listener ganda.
 *  - Log hanya berjalan saat `__DEV__` bernilai true, dan tidak mencetak token.
 */

import { useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

export interface UseAppLifecycleOptions {
  /** Dipanggil saat status berubah ke 'background' atau 'inactive' */
  onBackground?: () => void | Promise<void>;
  /** Dipanggil saat aplikasi kembali ke 'active' dari 'background' atau 'inactive' */
  onForeground?: () => void | Promise<void>;
}

export interface AppLifecycleInfo {
  appState: AppStateStatus;
  backgroundCount: number;
  lastActiveAt: string | null;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function useAppLifecycle(
  options: UseAppLifecycleOptions = {}
): AppLifecycleInfo {
  const initialState: AppStateStatus =
    (AppState.currentState as AppStateStatus | null | undefined) ?? 'active';
  const [appState, setAppState] = useState<AppStateStatus>(initialState);
  const [backgroundCount, setBackgroundCount] = useState(0);
  const [lastActiveAt, setLastActiveAt] = useState<string | null>(null);

  const prevStateRef = useRef<AppStateStatus>(initialState);
  const onBackgroundRef = useRef(options.onBackground);
  const onForegroundRef = useRef(options.onForeground);

  useEffect(() => {
    onBackgroundRef.current = options.onBackground;
    onForegroundRef.current = options.onForeground;
  });

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        const prevState = prevStateRef.current;
        prevStateRef.current = nextState;
        setAppState(nextState);

        if (__DEV__) {
          console.log(`[AppLifecycle] ${prevState} -> ${nextState}`);
        }

        const isLeavingActive =
          prevState === 'active' &&
          (nextState === 'background' || nextState === 'inactive');

        if (isLeavingActive) {
          if (nextState === 'background') {
            setBackgroundCount((c) => c + 1);
          }
          void onBackgroundRef.current?.();
          return;
        }

        // Juga hitung bila masuk ke background dari inactive
        if (prevState === 'inactive' && nextState === 'background') {
          setBackgroundCount((c) => c + 1);
        }

        const isReturningToActive =
          nextState === 'active' &&
          (prevState === 'background' || prevState === 'inactive');

        if (isReturningToActive) {
          setLastActiveAt(formatTime(new Date()));
          void onForegroundRef.current?.();
        }
      }
    );

    return () => {
      subscription.remove();
    };
  }, []);

  return {
    appState,
    backgroundCount,
    lastActiveAt,
  };
}
