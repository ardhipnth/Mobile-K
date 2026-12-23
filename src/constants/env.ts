/**
 * env.ts — Sumber tunggal konfigurasi environment KampusMarket
 *
 * Membaca variabel `EXPO_PUBLIC_*` dan memvalidasi kelengkapannya.
 * PENTING: Jangan pernah mencetak nilai kunci atau URL ke console atau UI.
 */

export type AppEnvironment = 'development' | 'preview' | 'production';

const rawAppEnv = (process.env.EXPO_PUBLIC_APP_ENV ?? 'development').trim();

export const APP_ENV: AppEnvironment =
  rawAppEnv === 'production'
    ? 'production'
    : rawAppEnv === 'preview'
      ? 'preview'
      : 'development';

export const IS_PROD = APP_ENV === 'production';

export const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
export const SUPABASE_KEY = (process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '').trim();

/**
 * Bernilai true apabila seluruh variabel konfigurasi wajib terisi
 * dan URL menggunakan skema HTTPS.
 */
export const IS_ENV_VALID =
  SUPABASE_URL.length > 0 &&
  SUPABASE_URL.startsWith('https://') &&
  SUPABASE_KEY.length > 0;
