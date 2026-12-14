/**
 * notificationService.ts — Layanan Push Notification KampusMarket
 *
 * Menyediakan:
 *  - Handler foreground    : setNotificationHandler agar banner, daftar, dan suara tetap tampil
 *  - isPushSupported()     : mengecek dukungan perangkat fisik & build (bukan Expo Go)
 *  - registerForPush()     : buat channel Android → cek/minta izin → ambil Expo Push Token
 *  - saveTokenToServer()   : simpan/upsert token ke tabel Supabase `push_tokens` via authFetch
 *
 * PENTING:
 *  - Jangan pernah mencetak Expo Push Token atau access token ke console.
 *  - user_id tidak dikirim dari aplikasi; Supabase mengisinya otomatis via auth/RLS.
 */

import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { authFetch } from '@/services/apiClient';
import { ApiError } from '@/utils/apiError';

// ─── Konfigurasi Foreground Notification Handler ────────────────────────────────

/**
 * Mengatur agar notifikasi tetap tampil saat aplikasi sedang terbuka (foreground),
 * baik sebagai banner, di daftar notifikasi, maupun memainkan suara.
 * Dilewati di Expo Go (storeClient) dan web, serta dibungkus try/catch agar
 * tidak crash jika modul native tidak tersedia.
 */
if (
  Platform.OS !== 'web' &&
  Constants.executionEnvironment !== 'storeClient' &&
  typeof Notifications.setNotificationHandler === 'function'
) {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Abaikan jika native notification handler gagal dipasang di lingkungan terbatas
  }
}

// ─── Tipe Data ────────────────────────────────────────────────────────────────

export interface PushSupportResult {
  supported: boolean;
  reason?: string;
}

export type RegisterPushStatus =
  | 'granted'
  | 'denied'
  | 'blocked'
  | 'unsupported';

export interface RegisterPushResult {
  status: RegisterPushStatus;
  token?: string;
  reason?: string;
}

// ─── 1. Cek Dukungan Perangkat & Lingkungan ───────────────────────────────────

/**
 * Memeriksa apakah perangkat dan lingkungan runtime mendukung push notification.
 * Mengembalikan `supported: false` beserta alasan Bahasa Indonesia bila:
 *  - Aplikasi berjalan di Expo Go (`Constants.executionEnvironment === 'storeClient'`)
 *  - Aplikasi berjalan di emulator/simulator (`!Device.isDevice`)
 *  - Aplikasi berjalan di peramban web (`Platform.OS === 'web'`)
 */
export function isPushSupported(): PushSupportResult {
  if (Constants.executionEnvironment === 'storeClient') {
    return {
      supported: false,
      reason:
        'Push notification tidak didukung di Expo Go. Gunakan development build atau versi aplikasi rilis.',
    };
  }

  if (Platform.OS === 'web') {
    return {
      supported: false,
      reason:
        'Push notification hanya tersedia pada perangkat Android dan iOS, bukan di peramban web.',
    };
  }

  if (!Device.isDevice) {
    return {
      supported: false,
      reason:
        'Push notification memerlukan perangkat fisik Android atau iOS dan tidak berjalan di emulator/simulator.',
    };
  }

  return { supported: true };
}

// ─── 2. Registrasi Push & Ambil Expo Push Token ───────────────────────────────

/**
 * Menjalankan alur registrasi push notification:
 *  (a) Di Android: membuat notification channel `'default'` SEBELUM meminta izin.
 *  (b) Memeriksa izin saat ini via `getPermissionsAsync()`, lalu meminta lewat
 *      `requestPermissionsAsync()` bila belum diizinkan.
 *  (c) Mengambil Expo Push Token via `getExpoPushTokenAsync({ projectId })`.
 */
export async function registerForPush(): Promise<RegisterPushResult> {
  const support = isPushSupported();
  if (!support.supported) {
    return {
      status: 'unsupported',
      reason: support.reason,
    };
  }

  // (a) Di Android, buat channel 'default' sebelum meminta izin (wajib Android 13+)
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Notifikasi KampusMarket',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#1D4ED8',
    });
  }

  // (b) Cek izin saat ini, minta bila belum diberikan
  const existingPermission = await Notifications.getPermissionsAsync();
  let finalPermission = existingPermission;

  if (!existingPermission.granted && existingPermission.status !== 'granted') {
    finalPermission = await Notifications.requestPermissionsAsync();
  }

  if (!finalPermission.granted && finalPermission.status !== 'granted') {
    if (finalPermission.canAskAgain === false) {
      return {
        status: 'blocked',
        reason:
          'Izin notifikasi diblokir oleh sistem. Buka Pengaturan perangkat untuk mengaktifkan notifikasi.',
      };
    }

    return {
      status: 'denied',
      reason:
        'Izin notifikasi ditolak. Aktifkan izin notifikasi agar Anda dapat menerima info pesanan dan pesan baru.',
    };
  }

  // (c) Ambil Expo Push Token memakai EAS projectId dari app config
  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  if (!projectId) {
    throw new Error(
      'EAS projectId tidak ditemukan. Pastikan konfigurasi extra.eas.projectId tersedia.'
    );
  }

  const tokenResult = await Notifications.getExpoPushTokenAsync({ projectId });

  return {
    status: 'granted',
    token: tokenResult.data,
  };
}

// ─── 3. Simpan Token ke Supabase ──────────────────────────────────────────────

/**
 * Menyimpan atau memperbarui Expo Push Token pengguna ke tabel Supabase `push_tokens`.
 * Mengirim ke POST `/rest/v1/push_tokens?on_conflict=user_id,token` via `authFetch`.
 *
 * Catatan: `user_id` tidak dikirim karena diisi otomatis oleh Supabase/RLS.
 * Jangan pernah mencetak token ke console.
 */
export async function saveTokenToServer(token: string): Promise<void> {
  const response = await authFetch(
    '/rest/v1/push_tokens?on_conflict=user_id,token',
    {
      method: 'POST',
      headers: {
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        token,
        platform: Platform.OS,
        device_name: Device.modelName,
      }),
    }
  );

  if (!response.ok) {
    throw new ApiError(
      'http',
      `Gagal menyimpan token notifikasi ke server (kode ${response.status}).`,
      response.status
    );
  }
}
