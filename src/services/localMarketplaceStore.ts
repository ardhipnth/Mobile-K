import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

import { SEED_PRODUCTS } from '@/data/seed';
import type { Product } from '@/types/product';
import type { WishlistItem } from '@/types/wishlist';

const STORAGE_KEY = 'kampusmarket:database:v1';

interface LocalDatabase {
  version: 1;
  products: Product[];
  wishlist: WishlistItem[];
}

let writeQueue: Promise<void> = Promise.resolve();

function parseDatabase(raw: string): LocalDatabase {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('version' in parsed) ||
      parsed.version !== 1 ||
      !('products' in parsed) ||
      !Array.isArray(parsed.products) ||
      !('wishlist' in parsed) ||
      !Array.isArray(parsed.wishlist)
    ) {
      throw new Error('Format data tidak dikenali.');
    }
    return parsed as LocalDatabase;
  } catch {
    throw new Error(
      'Data lokal KampusMarket tidak dapat dibaca. Hapus data aplikasi lalu buka kembali.',
    );
  }
}

async function ensureDatabase(): Promise<void> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw !== null) {
    parseDatabase(raw);
    return;
  }

  const initialData: LocalDatabase = {
    version: 1,
    products: SEED_PRODUCTS,
    wishlist: [],
  };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(initialData));
}

async function readDatabase(): Promise<LocalDatabase> {
  await writeQueue;
  await ensureDatabase();
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    throw new Error('Data lokal gagal disiapkan. Silakan coba lagi.');
  }
  return parseDatabase(raw);
}

function updateDatabase<T>(
  update: (database: LocalDatabase) => T,
): Promise<T> {
  const operation = writeQueue.then(async () => {
    await ensureDatabase();
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      throw new Error('Data lokal gagal disiapkan. Silakan coba lagi.');
    }
    const database = parseDatabase(raw);
    const result = update(database);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(database));
    return result;
  });
  writeQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

export async function getStoredProducts(): Promise<Product[]> {
  return (await readDatabase()).products;
}

export async function getStoredProduct(id: string): Promise<Product | undefined> {
  return (await readDatabase()).products.find((product) => product.id === id);
}

export async function addStoredProduct(
  product: Omit<Product, 'id' | 'createdAt'>,
): Promise<Product> {
  return updateDatabase((database) => {
    const savedProduct: Product = {
      ...product,
      id: Crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    database.products.unshift(savedProduct);
    return savedProduct;
  });
}

export async function updateStoredProduct(
  id: string,
  changes: Partial<Omit<Product, 'id' | 'sellerId'>>,
): Promise<Product> {
  return updateDatabase((database) => {
    const index = database.products.findIndex((product) => product.id === id);
    if (index < 0) {
      throw new Error('Barang tidak ditemukan.');
    }
    const updatedProduct = { ...database.products[index], ...changes, id };
    database.products[index] = updatedProduct;
    return updatedProduct;
  });
}

export async function deleteStoredProduct(id: string): Promise<void> {
  await updateDatabase((database) => {
    const nextProducts = database.products.filter((product) => product.id !== id);
    if (nextProducts.length === database.products.length) {
      throw new Error('Barang tidak ditemukan.');
    }
    database.products = nextProducts;
    database.wishlist = database.wishlist.filter((item) => item.productId !== id);
  });
}

export async function getStoredWishlist(
  ownerId: string,
): Promise<WishlistItem[]> {
  return (await readDatabase()).wishlist.filter((item) => item.ownerId === ownerId);
}

export async function getStoredWishlistProductIds(
  ownerId: string,
): Promise<Set<string>> {
  return new Set((await getStoredWishlist(ownerId)).map((item) => item.productId));
}

export async function addStoredWishlistItem(
  ownerId: string,
  productId: string,
): Promise<WishlistItem> {
  return updateDatabase((database) => {
    const existing = database.wishlist.find(
      (item) => item.ownerId === ownerId && item.productId === productId,
    );
    if (existing) return existing;

    const product = database.products.find((item) => item.id === productId);
    if (!product) {
      throw new Error('Barang tidak ditemukan.');
    }

    const item: WishlistItem = {
      id: Crypto.randomUUID(),
      ownerId,
      productId,
      isBought: false,
      createdAt: new Date().toISOString(),
      product: {
        id: product.id,
        title: product.title,
        price: product.price,
        imageUrl: product.imageUrl,
        sellerName: product.sellerName,
        faculty: product.faculty,
        condition: product.condition,
        location: product.location,
      },
    };
    database.wishlist.unshift(item);
    return item;
  });
}

export async function updateStoredWishlistItem(
  ownerId: string,
  id: string,
  isBought: boolean,
): Promise<WishlistItem> {
  return updateDatabase((database) => {
    const item = database.wishlist.find(
      (entry) => entry.id === id && entry.ownerId === ownerId,
    );
    if (!item) {
      throw new Error('Item wishlist tidak ditemukan.');
    }
    item.isBought = isBought;
    return item;
  });
}

export async function deleteStoredWishlistItem(
  ownerId: string,
  productId: string,
): Promise<void> {
  await updateDatabase((database) => {
    database.wishlist = database.wishlist.filter(
      (item) => item.ownerId !== ownerId || item.productId !== productId,
    );
  });
}
