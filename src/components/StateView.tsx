import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/utils/appTheme';

export type StateViewStatus = 'loading' | 'error' | 'empty';

export interface StateViewProps {
  /** Status tampilan: loading, error, atau empty */
  status: StateViewStatus;
  /** Judul khusus (opsional, jika tidak diset menggunakan judul default tiap status) */
  title?: string;
  /** Pesan penjelasan atau pesan dari ApiError */
  message?: string;
  /** Callback saat tombol "Coba Lagi" ditekan pada kondisi error */
  onRetry?: () => void;
  /** Label tombol retry (default: 'Coba Lagi') */
  retryLabel?: string;
}

/**
 * StateView — Komponen reusable untuk menampilkan status request:
 *  - 'loading' : Placeholder kartu saat data sedang dimuat.
 *  - 'error'   : Ikon peringatan, judul "Gagal memuat data", pesan error, dan tombol "Coba Lagi"
 *  - 'empty'   : Ikon kosong dan pesan "Belum ada barang"
 */
export function StateView({
  status,
  title,
  message,
  onRetry,
  retryLabel = 'Coba Lagi',
}: StateViewProps) {
  const { colors } = useAppTheme();

  if (status === 'loading') {
    return (
      <View
        style={[styles.loadingContainer, { backgroundColor: colors.background }]}
        accessibilityRole="progressbar"
        accessibilityLabel="Memuat data... Mohon tunggu sebentar."
      >
        <View style={styles.loadingHeader} importantForAccessibility="no">
          <View
            style={[
              styles.skeleton,
              styles.skeletonHeading,
              { backgroundColor: colors.surfaceMuted },
            ]}
          />
          <View
            style={[
              styles.skeleton,
              styles.skeletonAvatar,
              { backgroundColor: colors.surfaceMuted },
            ]}
          />
        </View>
        <View
          style={[
            styles.skeleton,
            styles.skeletonSearch,
            { backgroundColor: colors.surfaceMuted },
          ]}
          importantForAccessibility="no"
        />
        <View style={styles.loadingChips} importantForAccessibility="no">
          {[0, 1, 2].map((chip) => (
            <View
              key={chip}
              style={[
                styles.skeleton,
                styles.skeletonChip,
                { backgroundColor: colors.surfaceMuted },
              ]}
            />
          ))}
        </View>
        <View
          style={[
            styles.skeleton,
            styles.skeletonBanner,
            { backgroundColor: colors.surfaceMuted },
          ]}
          importantForAccessibility="no"
        />
        <View style={styles.loadingGrid} importantForAccessibility="no">
          {[0, 1, 2, 3].map((card) => (
            <View
              key={card}
              style={[
                styles.skeletonProduct,
                { backgroundColor: colors.surface },
              ]}
            >
              <View
                style={[
                  styles.skeleton,
                  styles.skeletonProductImage,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              />
              <View
                style={[
                  styles.skeleton,
                  styles.skeletonText,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              />
              <View
                style={[
                  styles.skeleton,
                  styles.skeletonTextShort,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              />
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (status === 'error') {
    const errorHeading = title || 'Gagal memuat data';
    const errorMessage =
      message || 'Terjadi kesalahan saat memuat data. Silakan coba lagi.';

    return (
      <View
        style={styles.container}
        accessibilityRole="alert"
        accessibilityLabel={`${errorHeading}. ${errorMessage}. Ketuk tombol Coba Lagi untuk mengulang.`}
      >
        <View style={[styles.iconContainer, { backgroundColor: colors.dangerBg }]}>
          <Ionicons
            name="alert-circle-outline"
            size={32}
            color={colors.danger}
            importantForAccessibility="no"
          />
        </View>
        <Text
          style={[styles.errorTitle, { color: colors.textPrimary }]}
          importantForAccessibility="no"
        >
          {errorHeading}
        </Text>
        <Text
          style={[styles.errorMessage, { color: colors.textSecondary }]}
          importantForAccessibility="no"
        >
          {errorMessage}
        </Text>
        {onRetry && (
          <Pressable
            style={({ pressed }) => [
              styles.retryButton,
              { backgroundColor: colors.accent, shadowColor: colors.accent },
              pressed && styles.retryButtonPressed,
            ]}
            onPress={onRetry}
            accessibilityRole="button"
            accessibilityLabel={retryLabel}
            accessibilityHint="Ketuk untuk memuat ulang data dari penyimpanan perangkat"
          >
            <Ionicons
              name="refresh"
              size={18}
              color="#FFFFFF"
              importantForAccessibility="no"
            />
            <Text style={styles.retryButtonText} importantForAccessibility="no">
              {retryLabel}
            </Text>
          </Pressable>
        )}
      </View>
    );
  }

  if (status === 'empty') {
    const emptyTitle = title || 'Belum ada barang';
    const emptyMessage =
      message ||
      'Belum ada barang bekas yang tersedia saat ini. Jadilah yang pertama berjualan!';

    return (
      <View
        style={styles.container}
        accessibilityRole="text"
        accessibilityLabel={`${emptyTitle}. ${emptyMessage}`}
      >
        <View style={[styles.iconContainer, { backgroundColor: colors.accentSoft }]}>
          <Ionicons
            name="file-tray-outline"
            size={32}
            color={colors.accentText}
            importantForAccessibility="no"
          />
        </View>
        <Text
          style={[styles.emptyTitle, { color: colors.textPrimary }]}
          importantForAccessibility="no"
        >
          {emptyTitle}
        </Text>
        <Text
          style={[styles.emptySubtitle, { color: colors.textSecondary }]}
          importantForAccessibility="no"
        >
          {emptyMessage}
        </Text>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 28,
  },
  loadingContainer: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 14,
  },
  loadingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  loadingChips: {
    flexDirection: 'row',
    gap: 8,
  },
  loadingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  skeletonProduct: {
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 44,
    padding: 8,
    borderRadius: 16,
    gap: 7,
  },
  skeleton: {
    borderRadius: 8,
  },
  skeletonHeading: {
    width: '42%',
    height: 22,
  },
  skeletonAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  skeletonSearch: {
    width: '100%',
    height: 40,
    borderRadius: 12,
  },
  skeletonChip: {
    width: '24%',
    height: 28,
    borderRadius: 14,
  },
  skeletonBanner: {
    width: '100%',
    height: 72,
    borderRadius: 16,
  },
  skeletonProductImage: {
    width: '100%',
    aspectRatio: 1.6,
    borderRadius: 10,
  },
  skeletonText: {
    width: '76%',
    height: 12,
  },
  skeletonTextShort: {
    width: '48%',
    height: 10,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 10,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 10,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    minHeight: 44,
    minWidth: 44,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  retryButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
