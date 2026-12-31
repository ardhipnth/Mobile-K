/**
 * theme.ts — Design System KampusMarket
 *
 * Identitas Brand:
 *  - Nama    : KampusMarket
 *  - Tagline : "Platform Jual Beli Mahasiswa Terverifikasi KTM"
 */

import { Ionicons } from '@expo/vector-icons';

export const BRAND_INFO = {
  name: 'KampusMarket',
  tagline: 'Platform Jual Beli Mahasiswa Terverifikasi KTM',
  verificationLabel: 'Akun KampusMarket • Verifikasi KTM',
} as const;

export const THEME_PALETTE = {
  background: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  primary: '#2563EB',
  primaryPressed: '#1D4ED8',
  primaryTint: '#EFF6FF',
  primaryBorder: '#BFDBFE',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  star: '#FBBF24',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FCA5A5',
  categoryPastels: {
    buku: '#FEF3C7',
    elektronik: '#DBEAFE',
    kos: '#FFEDD5',
    sepeda: '#E0F2FE',
    fashion: '#FEE2E2',
    jasa: '#DCFCE7',
  },
} as const;

export interface MarketCategory {
  id: string;
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  pastelBg: string;
  iconColor: string;
  keywords: string[];
}

export const MARKET_CATEGORIES: MarketCategory[] = [
  {
    id: 'buku',
    label: 'Buku',
    value: 'Buku',
    icon: 'book',
    pastelBg: THEME_PALETTE.categoryPastels.buku,
    iconColor: '#B45309',
    keywords: ['buku', 'modul', 'catatan', 'kalkulus', 'komputer', 'hukum', 'kedokteran', 'mipa'],
  },
  {
    id: 'elektronik',
    label: 'Elektronik',
    value: 'Elektronik',
    icon: 'laptop',
    pastelBg: THEME_PALETTE.categoryPastels.elektronik,
    iconColor: '#1D4ED8',
    keywords: ['elektronik', 'laptop', 'hp', 'kipas', 'rice', 'kalkulator', 'charger'],
  },
  {
    id: 'kos',
    label: 'Kos',
    value: 'Kos',
    icon: 'home',
    pastelBg: THEME_PALETTE.categoryPastels.kos,
    iconColor: '#C2410C',
    keywords: ['kos', 'perlengkapan', 'meja', 'kursi', 'lemari', 'kasur', 'galon', 'umum'],
  },
  {
    id: 'sepeda',
    label: 'Sepeda',
    value: 'Sepeda',
    icon: 'bicycle',
    pastelBg: THEME_PALETTE.categoryPastels.sepeda,
    iconColor: '#0369A1',
    keywords: ['sepeda', 'motor', 'helm', 'transportasi'],
  },
  {
    id: 'fashion',
    label: 'Fashion',
    value: 'Fashion',
    icon: 'shirt',
    pastelBg: THEME_PALETTE.categoryPastels.fashion,
    iconColor: '#BE123C',
    keywords: ['fashion', 'aksesoris', 'cincin', 'baju', 'jaket', 'sepatu', 'tas', 'seni'],
  },
  {
    id: 'jasa',
    label: 'Jasa',
    value: 'Jasa',
    icon: 'restaurant',
    pastelBg: THEME_PALETTE.categoryPastels.jasa,
    iconColor: '#15803D',
    keywords: ['jasa', 'makanan', 'nasi', 'kalasan', 'print', 'ketik', 'paket'],
  },
];

export function matchesMarketCategory(
  categoryOrTitle: string,
  categoryId: string,
): boolean {
  const cat = MARKET_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return false;
  const normalized = categoryOrTitle.trim().toLowerCase();
  return cat.keywords.some((kw) => normalized.includes(kw));
}
