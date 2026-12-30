/**
 * apiClient.ts — Client HTTP terautentikasi untuk Supabase REST API
 *
 * Mengirim request ke endpoint Supabase dengan menyertakan:
 *  - Header `apikey`: SUPABASE_KEY
 *  - Header `Authorization`: Bearer ${token} (diambil dari SecureStore)
 *  - Header `Content-Type`: application/json
 *
 * Menangani semua kemungkinan kegagalan request secara terpusat:
 *  - Error jaringan (offline)    → ApiError kind 'network'
 *  - HTTP 401 Unauthorized       → logout otomatis + ApiError kind 'unauthorized'
 *  - HTTP 4xx/5xx lainnya        → ApiError kind 'http' dengan pesan per status
 *
 * PENTING: Jangan pernah mencetak access token ke console!
 */

import { SUPABASE_KEY, SUPABASE_URL } from '@/constants/api';
import { IS_ENV_VALID } from '@/constants/env';
import { refreshSession } from '@/services/authService';
import {
  deleteAccessToken,
  deleteRefreshToken,
  getAccessToken,
  getRefreshToken,
  saveAccessToken,
  saveRefreshToken,
} from '@/utils/secureStore';
import { ApiError } from '@/utils/apiError';

// ─── Event Listener Sesi Unauthorized (401) ──────────────────────────────────

type UnauthorizedListener = () => void | Promise<void>;

const unauthorizedListeners = new Set<UnauthorizedListener>();

/**
 * Mendaftarkan callback ketika terjadi respon 401 Unauthorized (sesi berakhir/invalid).
 * Mengembalikan fungsi unsubscribe untuk melepas listener.
 */
export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

/**
 * Menjalankan seluruh listener yang terdaftar ketika request mendapatkan status 401.
 */
export async function notifyUnauthorized(): Promise<void> {
  const promises: (void | Promise<void>)[] = [];
  unauthorizedListeners.forEach((listener) => {
    try {
      promises.push(listener());
    } catch (err) {
      if (__DEV__) {
        console.error('[apiClient] Error pada unauthorized listener:', err);
      }
    }
  });
  await Promise.all(promises);
}

// ─── authFetch ────────────────────────────────────────────────────────────────

/**
 * Mengembalikan pesan error ramah pengguna berdasarkan kode status HTTP.
 * Digunakan secara internal oleh authFetch.
 */
function httpErrorMessage(status: number): string {
  switch (status) {
    case 400:
      return 'Permintaan tidak valid. Silakan coba lagi.';
    case 403:
      return 'Anda tidak punya akses ke halaman ini.';
    case 404:
      return 'Data tidak ditemukan.';
    case 500:
    case 502:
    case 503:
      return 'Terjadi kesalahan pada server. Silakan coba lagi.';
    default:
      return `Terjadi kesalahan pada request (kode ${status}). Silakan coba lagi.`;
  }
}

const REQUEST_TIMEOUT_MS = 15_000;
let refreshInFlight: Promise<string | null> | null = null;

function getCustomHeaders(options?: RequestInit): Record<string, string> {
  const headers: Record<string, string> = {};
  if (!options?.headers) return headers;

  if (typeof (options.headers as Headers).forEach === 'function') {
    (options.headers as Headers).forEach((value, key) => {
      headers[key] = value;
    });
  } else if (Array.isArray(options.headers)) {
    options.headers.forEach(([key, value]) => {
      headers[key] = value;
    });
  } else {
    Object.assign(headers, options.headers as Record<string, string>);
  }
  return headers;
}

async function fetchWithToken(
  url: string,
  options: RequestInit | undefined,
  token: string,
): Promise<Response> {
  const callerSignal = options?.signal;
  const timeoutController = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => timeoutController.abort();

  if (callerSignal?.aborted) {
    timeoutController.abort();
  } else {
    callerSignal?.addEventListener('abort', onCallerAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    timeoutController.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_KEY,
        ...getCustomHeaders(options),
        Authorization: `Bearer ${token}`,
      },
      signal: timeoutController.signal,
    });
  } catch (error) {
    if (timedOut) {
      throw new ApiError(
        'network',
        'Waktu permintaan habis. Periksa koneksi internet Anda dan coba lagi.',
      );
    }
    if (callerSignal?.aborted) throw error;
    throw new ApiError(
      'network',
      'Tidak ada koneksi internet. Periksa koneksi Anda dan coba lagi.',
    );
  } finally {
    clearTimeout(timeoutId);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) return null;

      try {
        const session = await refreshSession(refreshToken);
        await saveAccessToken(session.accessToken);
        if (session.refreshToken) {
          await saveRefreshToken(session.refreshToken);
        }
        return session.accessToken;
      } catch (error) {
        if (error instanceof ApiError && error.kind === 'unauthorized') {
          return null;
        }
        throw error;
      }
    })();
  }

  const request = refreshInFlight;
  try {
    return await request;
  } finally {
    if (refreshInFlight === request) refreshInFlight = null;
  }
}

/**
 * Melakukan HTTP request terautentikasi ke Supabase REST API.
 * Mengambil token dari SecureStore (key "access_token") dan menyematkannya
 * ke header Authorization.
 *
 * Alur penanganan error:
 *  1. Bila fetch() sendiri gagal (tidak ada internet, DNS gagal, dsb.) →
 *       lempar ApiError kind 'network'
 *  2. Bila server membalas 401 →
 *       hapus token + notifikasi listener + lempar ApiError kind 'unauthorized'
 *  3. Bila response.ok === false (4xx/5xx selain 401) →
 *       lempar ApiError kind 'http' dengan pesan sesuai status
 *  4. Bila response.ok === true → kembalikan Response ke pemanggil
 *
 * @param path Endpoint path, misalnya '/rest/v1/products?select=*&order=id'
 * @param options Opsi RequestInit standar (method, body, custom headers, dll.)
 * @returns Promise<Response> dari fetch (hanya bila ok)
 * @throws Error 'Belum login' jika token tidak ada di SecureStore
 * @throws ApiError kind 'network' jika tidak ada koneksi internet
 * @throws ApiError kind 'unauthorized' jika server mengembalikan HTTP 401
 * @throws ApiError kind 'http' jika server mengembalikan HTTP 4xx/5xx lainnya
 */
export async function authFetch(
  path: string,
  options?: RequestInit
): Promise<Response> {
  if (!IS_ENV_VALID) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap. Periksa EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_KEY.',
    );
  }

  // 1. Ambil token dari SecureStore (key "access_token")
  const token = await getAccessToken();

  // 2. Bila token tidak ada, lempar Error "Belum login"
  if (!token || !token.trim()) {
    throw new Error('Belum login');
  }
  if (token.startsWith('local:')) {
    throw new Error('Sesi demo lokal tidak berlaku di Supabase. Silakan masuk ulang.');
  }

  // 3. Normalisasi path dan URL: ${SUPABASE_URL}${path}
  const baseUrl = SUPABASE_URL.replace(/\/+$/, '');
  const endpoint = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${endpoint}`;

  let response = await fetchWithToken(url, options, token);

  if (response.status === 401) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      response = await fetchWithToken(url, options, refreshedToken);
    }
    if (!refreshedToken || response.status === 401) {
      await deleteRefreshToken();
      await deleteAccessToken();
      await notifyUnauthorized();
      throw new ApiError(
        'unauthorized',
        'Sesi berakhir, silakan login lagi.',
        401,
      );
    }
  }

  // 7. Periksa response.ok: bila false, server membalas 4xx/5xx selain 401
  if (!response.ok) {
    throw new ApiError(
      'http',
      httpErrorMessage(response.status),
      response.status
    );
  }

  return response;
}
