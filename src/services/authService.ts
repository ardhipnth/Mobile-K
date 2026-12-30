import { IS_ENV_VALID, SUPABASE_KEY, SUPABASE_URL } from '@/constants/env';
import { ApiError } from '@/utils/apiError';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  nim: string;
  isNIMVerified: boolean;
}

export interface LoginPayload {
  accessToken: string;
  refreshToken?: string;
  user: AuthUser;
}

export interface ValidationError {
  field: string;
  message: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SupabaseAuthResponse {
  access_token?: string;
  refresh_token?: string;
  user?: {
    id?: string;
    email?: string;
    user_metadata?: {
      name?: string;
      nim?: string;
    };
  };
}

function assertSupabaseConfig(): void {
  if (!IS_ENV_VALID) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap. Isi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_KEY di .env.',
    );
  }
}

function buildHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/json',
    apikey: SUPABASE_KEY,
  };
}

async function readErrorMessage(response: Response): Promise<string> {
  let detail = '';
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null) {
      const values = body as Record<string, unknown>;
      const candidate =
        values.error_description ?? values.msg ?? values.message ?? values.error;
      if (typeof candidate === 'string') detail = candidate;
    }
  } catch {
    // The response may not contain JSON.
  }

  const normalized = detail.toLowerCase();
  if (
    response.status === 400 &&
    (normalized.includes('invalid login') ||
      normalized.includes('invalid credentials'))
  ) {
    return 'Email atau password salah. Periksa kembali dan coba lagi.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Periksa inbox email Anda.';
  }
  if (normalized.includes('user already registered')) {
    return 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.';
  }
  if (response.status === 429) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  }
  return detail || `Supabase menolak permintaan (HTTP ${response.status}).`;
}

async function sendAuthRequest(
  path: string,
  body: Record<string, unknown>,
): Promise<Response> {
  assertSupabaseConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    return await fetch(`${SUPABASE_URL.replace(/\/+$/, '')}${path}`, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(
      'network',
      'Tidak dapat terhubung ke Supabase. Periksa koneksi internet lalu coba lagi.',
    );
  } finally {
    clearTimeout(timer);
  }
}

async function readAuthPayload(
  response: Response,
  fallbackEmail: string,
): Promise<LoginPayload> {
  if (!response.ok) throw new Error(await readErrorMessage(response));
  const data = (await response.json()) as SupabaseAuthResponse;
  return mapAuthPayload(data, fallbackEmail);
}

function mapAuthPayload(
  data: SupabaseAuthResponse,
  fallbackEmail: string,
): LoginPayload {
  const accessToken = data.access_token;
  const authUser = data.user;
  if (!accessToken || !authUser?.id) {
    throw new Error('Supabase tidak mengembalikan sesi login yang valid.');
  }
  return {
    accessToken,
    refreshToken: data.refresh_token,
    user: {
      id: authUser.id,
      email: authUser.email ?? fallbackEmail,
      name: authUser.user_metadata?.name ?? '',
      nim: authUser.user_metadata?.nim ?? '',
      isNIMVerified: false,
    },
  };
}

export function validateLoginInput(
  email: string,
  password: string,
): ValidationError | null {
  if (!email.trim()) return { field: 'email', message: 'Email wajib diisi.' };
  if (!EMAIL_REGEX.test(email.trim())) {
    return { field: 'email', message: 'Format email tidak valid.' };
  }
  if (!password) return { field: 'password', message: 'Password wajib diisi.' };
  if (password.length < 8) {
    return { field: 'password', message: 'Password minimal 8 karakter.' };
  }
  return null;
}

export function validateRegisterInput(
  name: string,
  nim: string,
  email: string,
  password: string,
  confirmPassword: string,
): ValidationError | null {
  if (!name.trim()) {
    return { field: 'name', message: 'Nama lengkap wajib diisi.' };
  }
  if (name.trim().length < 3) {
    return { field: 'name', message: 'Nama lengkap minimal 3 karakter.' };
  }
  if (!/^\d{6,}$/.test(nim.trim())) {
    return { field: 'nim', message: 'NIM harus berisi minimal 6 angka.' };
  }
  if (!email.trim()) return { field: 'email', message: 'Email wajib diisi.' };
  if (!EMAIL_REGEX.test(email.trim())) {
    return {
      field: 'email',
      message: 'Format email tidak valid. Contoh: nama@kampus.ac.id',
    };
  }
  if (!password) {
    return { field: 'password', message: 'Password wajib diisi.' };
  }
  if (password.length < 8) {
    return { field: 'password', message: 'Password minimal 8 karakter.' };
  }
  if (!confirmPassword) {
    return {
      field: 'confirmPassword',
      message: 'Konfirmasi password wajib diisi.',
    };
  }
  if (password !== confirmPassword) {
    return {
      field: 'confirmPassword',
      message: 'Konfirmasi password tidak cocok dengan password.',
    };
  }
  return null;
}

export async function login(
  email: string,
  password: string,
): Promise<LoginPayload> {
  const normalizedEmail = email.trim().toLowerCase();
  const response = await sendAuthRequest(
    '/auth/v1/token?grant_type=password',
    { email: normalizedEmail, password },
  );
  return readAuthPayload(response, normalizedEmail);
}

export async function refreshSession(
  refreshToken: string,
): Promise<LoginPayload> {
  if (!refreshToken.trim()) {
    throw new ApiError('unauthorized', 'Refresh token tidak tersedia.');
  }

  const response = await sendAuthRequest(
    '/auth/v1/token?grant_type=refresh_token',
    { refresh_token: refreshToken },
  );
  if (response.status === 400 || response.status === 401) {
    throw new ApiError(
      'unauthorized',
      await readErrorMessage(response),
      response.status,
    );
  }
  return readAuthPayload(response, '');
}

export async function register(
  name: string,
  nim: string,
  email: string,
  password: string,
): Promise<LoginPayload> {
  const normalizedEmail = email.trim().toLowerCase();
  const response = await sendAuthRequest('/auth/v1/signup', {
    email: normalizedEmail,
    password,
    data: { name: name.trim(), nim: nim.trim() },
  });
  if (!response.ok) throw new Error(await readErrorMessage(response));

  const payload = (await response.json()) as SupabaseAuthResponse;
  if (payload.access_token && payload.user?.id) {
    return mapAuthPayload(payload, normalizedEmail);
  }

  throw new Error(
    'Akun berhasil dibuat. Konfirmasi email Anda sebelum masuk ke aplikasi.',
  );
}
