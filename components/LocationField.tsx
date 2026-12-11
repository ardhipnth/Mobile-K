/**
 * LocationField.tsx — Komponen input titik COD / lokasi barang untuk form jual barang
 *
 * Table of Contents:
 *   1.1 Imports
 *   1.2 Export Default Function (LocationField)
 *       2.1 State
 *       2.2 Function
 *       2.3 Main Render
 *   1.3 Stylesheet
 */

// ─── 1.1 Imports ──────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';

export interface LocationCoords {
  latitude: number;
  longitude: number;
}

export interface LocationFieldProps {
  /** Callback ke form untuk mengirim koordinat { latitude, longitude } atau null saat dihapus */
  onChange?: (coords: LocationCoords | null) => void;
}

// ─── 1.2 Export Default Function ──────────────────────────────────────────────
export function LocationField({ onChange }: LocationFieldProps) {
  // ── 2.1 State ───────────────────────────────────────────────────────────────
  // State null berarti penjual belum mengambil/menandai titik lokasi COD (opsional)
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // ── 2.2 Function ────────────────────────────────────────────────────────────
  /**
   * Meminta izin lokasi foreground lalu mengambil posisi GPS terkini.
   * Menangani: izin ditolak, GPS mati, pembatalan dialog lokasi, dan error tak terduga.
   */
  async function handleUseMyLocation() {
    if (isLoading) return;

    setIsLoading(true);
    try {
      // 1. Minta izin akses lokasi foreground kepada pengguna
      const permission = await Location.requestForegroundPermissionsAsync();

      // Tangani bila izin ditolak oleh pengguna (tidak boleh lanjut ke GPS & tidak crash)
      if (permission.status !== 'granted') {
        const isBlocked = permission.canAskAgain === false;
        Alert.alert(
          'Izin Lokasi Diperlukan',
          isBlocked
            ? 'Izin lokasi diblokir oleh sistem. Aktifkan izin lokasi di Pengaturan agar titik COD barang dapat ditandai.'
            : 'Izin lokasi ditolak. KampusMarket membutuhkan izin lokasi untuk menandai titik temu (COD) dengan pembeli di area kampus.',
          isBlocked && Platform.OS !== 'web'
            ? [
                { text: 'Tutup', style: 'cancel' },
                {
                  text: 'Buka Pengaturan',
                  onPress: () => {
                    Linking.openSettings();
                  },
                },
              ]
            : [{ text: 'Mengerti' }]
        );
        return;
      }

      // 2. Pastikan layanan lokasi (GPS) perangkat dalam keadaan aktif
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        Alert.alert(
          'GPS Tidak Aktif',
          'Layanan lokasi (GPS) di perangkatmu sedang mati. Silakan aktifkan GPS terlebih dahulu lalu coba lagi.'
        );
        return;
      }

      // 3. Ambil posisi saat ini dengan akurasi Balanced (aman dan hemat baterai di Expo Go)
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      // Validasi hasil koordinat sebelum disimpan ke state (antisipasi hasil kosong)
      if (
        !currentLocation?.coords ||
        typeof currentLocation.coords.latitude !== 'number' ||
        typeof currentLocation.coords.longitude !== 'number'
      ) {
        Alert.alert(
          'Lokasi Tidak Tersedia',
          'Koordinat lokasi belum berhasil didapatkan. Pastikan sinyal GPS memadai lalu coba lagi.'
        );
        return;
      }

      // 4. Simpan LocationObject ke state lokal & kirim { latitude, longitude } ke form induk
      setLocation(currentLocation);
      onChange?.({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });
    } catch {
      // Tangani pembatalan dialog lokasi oleh user atau error sistem agar aplikasi tidak crash
      Alert.alert(
        'Gagal Mengambil Lokasi',
        'Pengambilan lokasi dibatalkan atau gagal diproses. Anda tetap dapat melanjutkan tanpa titik lokasi, atau coba lagi.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  /**
   * Menghapus titik lokasi yang sudah dipilih sehingga kembali ke state null (opsional).
   */
  function handleClearLocation() {
    // Kembalikan state lokal ke null dan beri tahu form induk bahwa lokasi dikosongkan
    setLocation(null);
    onChange?.(null);
  }

  // Hitung teks akurasi dengan aman karena accuracy bisa bernilai null (mis. di web)
  const accuracyText =
    location?.coords.accuracy !== null && location?.coords.accuracy !== undefined
      ? `±${Math.round(location.coords.accuracy)} m`
      : 'Tidak tersedia';

  // ── 2.3 Main Render ─────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>Titik COD / Lokasi Barang (Opsional)</Text>
      <Text style={styles.helperText}>
        Tandai posisi saat ini agar pembeli tahu perkiraan titik temu di kampus.
      </Text>

      {/* Tombol utama untuk meminta izin dan mengambil lokasi perangkat */}
      <Pressable
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.buttonPressed,
          isLoading && styles.buttonDisabled,
        ]}
        onPress={handleUseMyLocation}
        disabled={isLoading}
        accessibilityRole="button"
        accessibilityLabel={
          isLoading ? 'Sedang mengambil lokasi perangkat' : 'Gunakan Lokasi Saya'
        }
        accessibilityHint="Meminta izin lokasi lalu mengambil koordinat GPS untuk titik COD"
        accessibilityState={{ busy: isLoading, disabled: isLoading }}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : null}
        <Text style={styles.primaryButtonText} importantForAccessibility="no">
          {isLoading ? 'Mengambil Lokasi...' : 'Gunakan Lokasi Saya'}
        </Text>
      </Pressable>

      {/* State null: tampilkan keterangan bila lokasi belum diambil */}
      {!location && (
        <View
          style={styles.emptyBox}
          accessibilityRole="text"
          accessibilityLabel="Lokasi belum diambil. Lokasi bersifat opsional."
        >
          <Text style={styles.emptyText} importantForAccessibility="no">
            Lokasi belum diambil (opsional).
          </Text>
        </View>
      )}

      {/* Conditional rendering: tampilkan koordinat dan tombol Hapus Lokasi bila sudah ada */}
      {location && (
        <View
          style={styles.resultCard}
          accessibilityRole="summary"
          accessibilityLabel={`Lokasi COD dipilih. Latitude ${location.coords.latitude.toFixed(6)}, Longitude ${location.coords.longitude.toFixed(6)}, Akurasi ${accuracyText}`}
        >
          <View style={styles.coordRow} importantForAccessibility="no">
            <Text style={styles.coordLabel}>Latitude</Text>
            <Text style={styles.coordValue}>
              {location.coords.latitude.toFixed(6)}
            </Text>
          </View>

          <View style={styles.coordRow} importantForAccessibility="no">
            <Text style={styles.coordLabel}>Longitude</Text>
            <Text style={styles.coordValue}>
              {location.coords.longitude.toFixed(6)}
            </Text>
          </View>

          <View style={[styles.coordRow, styles.coordRowLast]} importantForAccessibility="no">
            <Text style={styles.coordLabel}>Akurasi</Text>
            <Text style={styles.coordValue}>{accuracyText}</Text>
          </View>

          {/* Tombol hapus agar lokasi tetap bersifat opsional */}
          <Pressable
            style={({ pressed }) => [
              styles.clearButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={handleClearLocation}
            accessibilityRole="button"
            accessibilityLabel="Hapus Lokasi"
            accessibilityHint="Menghapus titik lokasi COD yang sudah dipilih"
          >
            <Text style={styles.clearButtonText} importantForAccessibility="no">
              Hapus Lokasi
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export default LocationField;

// ─── 1.3 Stylesheet ───────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 10,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  helperText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#475569',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1D4ED8',
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptyBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  coordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  coordRowLast: {
    borderBottomWidth: 0,
  },
  coordLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  coordValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    fontVariant: ['tabular-nums'],
  },
  clearButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    minHeight: 44,
    minWidth: 44,
    borderRadius: 10,
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  clearButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
