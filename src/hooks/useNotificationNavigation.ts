/**
 * useNotificationNavigation.ts — Hook navigasi saat pengguna mengetuk notifikasi
 *
 * Menangani tiga kondisi:
 *  1. Aplikasi terbuka (foreground) atau di background:
 *     memakai `Notifications.addNotificationResponseReceivedListener` dan
 *     melepas subscription di cleanup.
 *  2. Aplikasi tertutup (killed) lalu dibuka dari ketukan notifikasi:
 *     membaca respons terakhir via `Notifications.getLastNotificationResponseAsync()`.
 *  3. Pengguna belum login:
 *     menyimpan rute tujuan sebagai pending, lalu menavigasi setelah
 *     `isAuthenticated === true` dan `isLoading === false`.
 *
 * Keamanan & Stabilitas:
 *  - Hanya aktif pada perangkat fisik dengan konfigurasi push yang tersedia.
 *  - Seluruh logika dibungkus `try/catch` agar tidak pernah memicu crash.
 *  - Mencatat identifier respons yang sudah ditangani agar tidak navigasi dua kali.
 *  - Tidak pernah mencetak payload, token, atau data sensitif ke console.
 */

import * as Notifications from 'expo-notifications';
import { type Href, useRouter, useSegments } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/context/AuthContext';
import { getRouteFromData } from '@/services/notificationRouting';
import { isPushSupported } from '@/services/notificationService';

interface PendingNavigation {
  route: string;
  responseId: string;
}

export function useNotificationNavigation(): void {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  const [pendingNavigation, setPendingNavigation] =
    useState<PendingNavigation | null>(null);
  const handledIdsRef = useRef<Set<string>>(new Set());
  const fallbackResponseIdRef = useRef(0);
  const navigatedResponseIdRef = useRef<string | null>(null);

  const handleResponse = useCallback(
    (response: Notifications.NotificationResponse | null | undefined) => {
      try {
        if (!response) return;

        const identifier = response.notification?.request?.identifier;
        if (typeof identifier === 'string' && identifier.length > 0) {
          if (handledIdsRef.current.has(identifier)) {
            return;
          }
          handledIdsRef.current.add(identifier);
        }

        const data: unknown = response.notification?.request?.content?.data;
        const route = getRouteFromData(data);
        if (!route) return;

        const responseId =
          typeof identifier === 'string' && identifier.length > 0
            ? identifier
            : `notification-${++fallbackResponseIdRef.current}`;
        setPendingNavigation({ route, responseId });
      } catch {
        // Abaikan error pemrosesan respons notifikasi agar aplikasi tetap stabil
      }
    },
    []
  );

  // 1 & 2. Pasang listener ketukan notifikasi & cek respons terakhir saat cold start
  useEffect(() => {
    let subscription: Notifications.EventSubscription | null = null;
    let isMounted = true;

    try {
      if (!isPushSupported().supported) {
        return;
      }

      subscription = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          handleResponse(response);
        }
      );

      Notifications.getLastNotificationResponseAsync()
        .then((lastResponse) => {
          if (isMounted && lastResponse) {
            handleResponse(lastResponse);
          }
        })
        .catch(() => {
          // Abaikan error saat membaca respons notifikasi terakhir
        });
    } catch {
      // Abaikan error inisialisasi listener di lingkungan yang tidak mendukung
    }

    return () => {
      isMounted = false;
      try {
        subscription?.remove();
      } catch {
        // Abaikan error saat melepas listener
      }
    };
  }, [handleResponse]);

  // 3. Eksekusi navigasi setelah sesi selesai dimuat dan pengguna terautentikasi
  useEffect(() => {
    if (!pendingNavigation || isLoading || !isAuthenticated) return;

    // Tunggu redirect dari AuthGuard selesai bila masih berada di grup (auth)
    const inAuthGroup = (segments[0] as string) === '(auth)';
    if (inAuthGroup) return;
    if (navigatedResponseIdRef.current === pendingNavigation.responseId) return;

    navigatedResponseIdRef.current = pendingNavigation.responseId;
    router.push(pendingNavigation.route as Href);
    void Promise.resolve().then(() => {
      setPendingNavigation((current) =>
        current?.responseId === pendingNavigation.responseId ? null : current,
      );
    });
  }, [pendingNavigation, isAuthenticated, isLoading, segments, router]);
}
