import { authFetch } from '@/services/apiClient';
import {
  mapWishlistItem,
  type WishlistItem,
  type WishlistItemDTO,
  type WishlistProductIdDTO,
} from '@/types/wishlist';

const DETAIL_SELECT =
  'id,product_id,note,is_bought,created_at,products(id,title,price,faculty_name,condition_desc,cod_location,image_url,seller_name,is_nim_verified)';

export async function fetchWishlistProductIds(
  signal?: AbortSignal,
): Promise<Set<string>> {
  const response = await authFetch('/rest/v1/wishlist?select=product_id', {
    signal,
  });
  const rows = (await response.json()) as WishlistProductIdDTO[];
  return new Set(rows.map((row) => String(row.product_id)));
}

export async function fetchWishlist(
  signal?: AbortSignal,
): Promise<WishlistItem[]> {
  const response = await authFetch(
    `/rest/v1/wishlist?select=${DETAIL_SELECT}&order=created_at.desc`,
    { signal },
  );
  const rows = (await response.json()) as WishlistItemDTO[];
  return rows.map(mapWishlistItem);
}

export async function addToWishlist(productId: string): Promise<WishlistItem> {
  const numericProductId = Number(productId);
  if (!Number.isSafeInteger(numericProductId) || numericProductId < 1) {
    throw new Error('ID barang tidak valid untuk ditambahkan ke wishlist.');
  }
  const response = await authFetch('/rest/v1/wishlist', {
    method: 'POST',
    body: JSON.stringify({ product_id: numericProductId }),
    headers: { Prefer: 'return=representation' },
  });
  const rows = (await response.json()) as WishlistItemDTO[];
  if (!rows[0]) throw new Error('Supabase tidak mengembalikan item wishlist.');
  return mapWishlistItem(rows[0]);
}

export async function updateWishlistBought(
  wishlistId: string,
  isBought: boolean,
): Promise<WishlistItem> {
  const response = await authFetch(
    `/rest/v1/wishlist?id=eq.${encodeURIComponent(wishlistId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ is_bought: isBought }),
      headers: { Prefer: 'return=representation' },
    },
  );
  const rows = (await response.json()) as WishlistItemDTO[];
  if (!rows[0]) throw new Error('Item wishlist tidak ditemukan.');
  return mapWishlistItem(rows[0]);
}

export async function removeFromWishlist(productId: string): Promise<void> {
  const numericProductId = Number(productId);
  if (!Number.isSafeInteger(numericProductId) || numericProductId < 1) {
    throw new Error('ID barang tidak valid untuk dihapus dari wishlist.');
  }
  await authFetch(
    `/rest/v1/wishlist?product_id=eq.${numericProductId}`,
    { method: 'DELETE' },
  );
}
