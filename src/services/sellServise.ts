import { SUPABASE_KEY, SUPABASE_URL } from '@/constants/api';
import { authFetch } from '@/services/apiClient';
import { getAccessToken } from '@/utils/secureStore';

const BUCKET = 'product-images';
const UPLOAD_TIMEOUT_MS = 30000;

export interface NewProductInput {
    title: string;
    price: number;
    facultyName: string;
    conditionDesc: string;
    codLocation: string;
    imageUrl: string;
    sellerName: string;
}

// ---- Decode base64 -> bytes (tanpa library tambahan) ----
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOOKUP = new Int16Array(128).fill(-1);
for (let i = 0; i < B64.length; i++) {
    LOOKUP[B64.charCodeAt(i)] = i;
}

function base64ToBytes(b64: string): Uint8Array {
    const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
    const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
    let p = 0;
    for (let i = 0; i < clean.length; i += 4) {
        const c1 = LOOKUP[clean.charCodeAt(i)];
        const c2 = LOOKUP[clean.charCodeAt(i + 1)];
        const c3 = i + 2 < clean.length ? LOOKUP[clean.charCodeAt(i + 2)] : -1;
        const c4 = i + 3 < clean.length ? LOOKUP[clean.charCodeAt(i + 3)] : -1;
        bytes[p++] = (c1 << 2) | (c2 >> 4);
        if (c3 !== -1) bytes[p++] = ((c2 & 15) << 4) | (c3 >> 2);
        if (c4 !== -1) bytes[p++] = ((c3 & 3) << 6) | c4;
    }
    return bytes;
}

/**
 * Mengunggah foto ke Supabase Storage (bucket publik "product-images")
 * dan mengembalikan URL publiknya.
 */
export async function uploadProductImage(
    base64: string,
    mimeType?: string | null,
): Promise<string> {
    const token = await getAccessToken();
    if (!token) {
        throw new Error('Sesi berakhir, silakan login lagi.');
    }

    const type =
        mimeType && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';
    const ext = type === 'image/png' ? 'png' : 'jpg';
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const bytes = base64ToBytes(base64);
    if (bytes.length === 0) {
        throw new Error('Foto tidak terbaca. Coba pilih foto lain.');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

    let response: Response;
    try {
        response = await fetch(
            `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`,
            {
                method: 'POST',
                headers: {
                    apikey: SUPABASE_KEY,
                    Authorization: `Bearer ${token}`,
                    'Content-Type': type,
                },
                body: bytes.buffer as any,
                signal: controller.signal,
            },
        );
    } catch {
        throw new Error('Gagal mengunggah foto. Periksa koneksi internet lalu coba lagi.');
    } finally {
        clearTimeout(timer);
    }

    if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            throw new Error('Tidak punya izin mengunggah foto. Coba login ulang.');
        }
        throw new Error(`Gagal mengunggah foto (kode ${response.status}).`);
    }

    return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
}

/** Menyimpan barang baru ke tabel products (seller_id terisi otomatis oleh server). */
export async function createProduct(input: NewProductInput): Promise<void> {
    const response = await authFetch('/rest/v1/products', {
        method: 'POST',
        body: JSON.stringify({
            title: input.title.trim(),
            price: input.price,
            faculty_name: input.facultyName,
            condition_desc: input.conditionDesc.trim(),
            cod_location: input.codLocation.trim(),
            image_url: input.imageUrl,
            seller_name: input.sellerName,
            is_nim_verified: false,
        }),
    });

    if (!response.ok) {
        throw new Error(`Gagal menyimpan barang (kode ${response.status}).`);
    }
    markProductsDirty();
}
// Penanda sederhana: beranda hanya perlu memuat ulang daftar barang setelah ada barang baru.
let productsDirty = false;

export function markProductsDirty(): void {
    productsDirty = true;
}

export function consumeProductsDirty(): boolean {
    const value = productsDirty;
    productsDirty = false;
    return value;
}