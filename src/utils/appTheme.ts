/**
 * appTheme.ts — Utilitas tema Terang/Gelap KampusMarket
 *
 * Palet terang diselaraskan dengan constants/theme.ts (#F5F7FA, #FFFFFF, #2563EB).
 */

import { useUserProfile, type ThemeMode } from '@/context/UserProfileContext';
import { THEME_PALETTE } from '@/constants/theme';

export interface AppThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentPressed: string;
  accentSoft: string;
  accentBorder: string;
  accentText: string;
  star: string;
  inputBg: string;
  inputBorder: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
  statusBarStyle: 'dark-content' | 'light-content';
}

const LIGHT_COLORS: AppThemeColors = {
  background: THEME_PALETTE.background,
  surface: THEME_PALETTE.surface,
  surfaceMuted: THEME_PALETTE.surfaceMuted,
  border: THEME_PALETTE.border,
  textPrimary: THEME_PALETTE.textPrimary,
  textSecondary: '#475569',
  textMuted: THEME_PALETTE.textSecondary,
  accent: THEME_PALETTE.primary,
  accentPressed: THEME_PALETTE.primaryPressed,
  accentSoft: THEME_PALETTE.primaryTint,
  accentBorder: THEME_PALETTE.primaryBorder,
  accentText: THEME_PALETTE.primary,
  star: THEME_PALETTE.star,
  inputBg: THEME_PALETTE.surface,
  inputBorder: THEME_PALETTE.border,
  danger: THEME_PALETTE.danger,
  dangerBg: THEME_PALETTE.dangerBg,
  dangerBorder: THEME_PALETTE.dangerBorder,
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
  accentPressed: '#1D4ED8',
  accentSoft: '#1E3A8A',
  accentBorder: '#3B82F6',
  accentText: '#93C5FD',
  star: '#FBBF24',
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
