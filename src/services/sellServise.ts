import { SUPABASE_KEY, SUPABASE_URL } from '@/constants/api';
import { IS_ENV_VALID } from '@/constants/env';
import { authFetch } from '@/services/apiClient';
import { getAccessToken } from '@/utils/secureStore';

const BUCKET = 'product-images';
const UPLOAD_TIMEOUT_MS = 30_000;

export interface NewProductInput {
  title: string;
  price: number;
  facultyName: string;
  conditionDesc: string;
  codLocation: string;
  imageUrl: string;
  sellerName: string;
  sellerId: string;
}

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const BASE64_LOOKUP = new Int16Array(128).fill(-1);
for (let index = 0; index < BASE64_ALPHABET.length; index += 1) {
  BASE64_LOOKUP[BASE64_ALPHABET.charCodeAt(index)] = index;
}

function base64ToBytes(value: string): Uint8Array {
  const normalized = value.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes = new Uint8Array(Math.floor((normalized.length * 3) / 4));
  let position = 0;
  for (let index = 0; index < normalized.length; index += 4) {
    const first = BASE64_LOOKUP[normalized.charCodeAt(index)];
    const second = BASE64_LOOKUP[normalized.charCodeAt(index + 1)];
    const third =
      index + 2 < normalized.length
        ? BASE64_LOOKUP[normalized.charCodeAt(index + 2)]
        : -1;
    const fourth =
      index + 3 < normalized.length
        ? BASE64_LOOKUP[normalized.charCodeAt(index + 3)]
        : -1;
    if (first < 0 || second < 0) continue;
    bytes[position++] = (first << 2) | (second >> 4);
    if (third >= 0) bytes[position++] = ((second & 15) << 4) | (third >> 2);
    if (fourth >= 0 && third >= 0) {
      bytes[position++] = ((third & 3) << 6) | fourth;
    }
  }
  return bytes.subarray(0, position);
}

export async function uploadProductImage(
  base64: string,
  mimeType?: string | null,
): Promise<string> {
  if (!IS_ENV_VALID) {
    throw new Error('Konfigurasi Supabase belum lengkap.');
  }
  const token = await getAccessToken();
  if (!token || token.startsWith('local:')) {
    throw new Error('Sesi Supabase tidak ditemukan. Silakan masuk kembali.');
  }
  if (!base64.trim()) {
    throw new Error('Foto tidak terbaca. Coba pilih foto lain.');
  }
  const type =
    mimeType && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';
  const extension = type === 'image/png' ? 'png' : 'jpg';
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const bytes = base64ToBytes(base64);
  if (!bytes.length) {
    throw new Error('Foto tidak terbaca. Coba pilih foto lain.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);
  const baseUrl = SUPABASE_URL.replace(/\/+$/, '');
  let response: Response;
  try {
    response = await fetch(
      `${baseUrl}/storage/v1/object/${BUCKET}/${path}`,
      {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token}`,
          'Content-Type': type,
        },
        body: bytes.buffer as ArrayBuffer,
        signal: controller.signal,
      },
    );
  } catch {
    throw new Error(
      'Gagal mengunggah foto ke Supabase. Periksa koneksi lalu coba lagi.',
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        'Supabase menolak unggahan foto. Periksa kebijakan bucket product-images.',
      );
    }
    throw new Error(`Gagal mengunggah foto (HTTP ${response.status}).`);
  }

  return `${baseUrl}/storage/v1/object/public/${BUCKET}/${path}`;
}

export async function createProduct(input: NewProductInput): Promise<void> {
  await authFetch('/rest/v1/products', {
    method: 'POST',
    body: JSON.stringify({
      title: input.title.trim(),
      price: input.price,
      faculty_name: input.facultyName,
      condition_desc: input.conditionDesc.trim(),
      cod_location: input.codLocation.trim(),
      image_url: input.imageUrl,
      seller_name: input.sellerName,
      seller_id: input.sellerId,
      is_nim_verified: false,
    }),
  });
  markProductsDirty();
}

let productsDirty = false;

export function markProductsDirty(): void {
  productsDirty = true;
}

export function consumeProductsDirty(): boolean {
  const value = productsDirty;
  productsDirty = false;
  return value;
}
