/**
 * appTheme.ts — Utilitas tema Terang/Gelap KampusMarket
 *
 * Menyediakan palet warna terang/gelap bernuansa biru dan emerald KampusMarket.
 */

import { useUserProfile, type ThemeMode } from '@/context/UserProfileContext';

export interface AppThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  accentText: string;
  inputBg: string;
  inputBorder: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
  statusBarStyle: 'dark-content' | 'light-content';
}

const LIGHT_COLORS: AppThemeColors = {
  background: '#F4F6F9',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  accent: '#2563EB',
  accentSoft: '#EFF6FF',
  accentBorder: '#BFDBFE',
  accentText: '#2563EB',
  inputBg: '#F8FAFC',
  inputBorder: '#CBD5E1',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FCA5A5',
  statusBarStyle: 'dark-content',
};

const DARK_COLORS: AppThemeColors = {
  background: '#0F172A',
  surface: '#1E293B',
  surfaceMuted: '#334155',
  border: '#334155',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  accent: '#2563EB',
  accentSoft: '#172554',
  accentBorder: '#1D4ED8',
  accentText: '#60A5FA',
  inputBg: '#0F172A',
  inputBorder: '#475569',
  danger: '#F87171',
  dangerBg: '#450A0A',
  dangerBorder: '#991B1B',
  statusBarStyle: 'light-content',
};

export interface AppTheme {
  themeMode: ThemeMode;
  isDark: boolean;
  colors: AppThemeColors;
}

export function useAppTheme(): AppTheme {
  const { themeMode } = useUserProfile();
  const isDark = themeMode === 'gelap';
  return {
    themeMode,
    isDark,
    colors: isDark ? DARK_COLORS : LIGHT_COLORS,
  };
}
