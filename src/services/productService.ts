import { authFetch } from '@/services/apiClient';
import { mapProduct, type Product, type ProductDTO } from '@/types/product';

export async function getProducts(): Promise<Product[]> {
  const response = await authFetch(
    '/rest/v1/products?select=*&order=id',
  );
  const rows = (await response.json()) as ProductDTO[];
  return rows.map(mapProduct);
}

export async function getProductById(id: string): Promise<Product | undefined> {
  const response = await authFetch(
    `/rest/v1/products?select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  const rows = (await response.json()) as ProductDTO[];
  return rows[0] ? mapProduct(rows[0]) : undefined;
}

export async function updateProduct(
  id: string,
  changes: Partial<Omit<Product, 'id' | 'sellerId'>>,
): Promise<Product> {
  const payload: Record<string, string | number> = {};
  if (changes.title !== undefined) payload.title = changes.title;
  if (changes.price !== undefined) payload.price = changes.price;
  if (changes.faculty !== undefined) payload.faculty_name = changes.faculty;
  if (changes.condition !== undefined) {
    payload.condition_desc = changes.condition;
  }
  if (changes.location !== undefined) {
    payload.cod_location = changes.location;
  }
  if (changes.imageUrl !== undefined) payload.image_url = changes.imageUrl;

  const response = await authFetch(
    `/rest/v1/products?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
      headers: { Prefer: 'return=representation' },
    },
  );
  const rows = (await response.json()) as ProductDTO[];
  if (!rows[0]) {
    throw new Error('Barang tidak ditemukan atau Anda tidak berhak mengubahnya.');
  }
  return mapProduct(rows[0]);
}

export async function deleteProduct(id: string): Promise<void> {
  await authFetch(
    `/rest/v1/products?id=eq.${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
}
