/**
<<<<<<< HEAD
 * peta.tsx — Halaman Peta Lokasi KampusMarket
 *
 * Rute: /peta  (di luar grup (tabs) dan (auth))
 * Dibuka melalui tombol "Lihat di Peta" di halaman /lokasi.
 *
 * Alur kerja:
 *  1. Lokasi    : Saat mount, komponen memanggil requestLocationPermission()
 *                 lalu getCurrentLocation() dari locationService.
 *                 Selama proses: ActivityIndicator; peta berpusat di CAMPUS_CENTER.
 *  2. State     : loading → (data | error). Bila error: tombol "Coba Lagi".
 *  3. Peta      : MapView layar penuh (flex:1). showsUserLocation aktif agar
 *                 titik biru bawaan OS juga muncul.
 *  4. Marker    : Setelah lokasi didapat, Marker diletakkan di koordinat pengguna
 *                 dengan judul "Lokasi Saya" dan deskripsi "Lat … · Lng …".
 *  5. Kamera    : animateToRegion() memindahkan kamera ke posisi pengguna
 *                 dengan animasi 800 ms. Delta 0.005° ≈ ±500 m.
 *  6. Tombol    :
 *     - "Pusatkan" → animateToRegion() kembali ke posisi pengguna.
 *     - "+" / "-"  → animateCamera() mengubah zoom ±1 level.
 *
 * Catatan Expo Go / react-native-maps:
 *  - Android  : MapView bekerja di Expo Go menggunakan Google Maps bawaan.
 *  - iOS      : MapView bekerja di Expo Go menggunakan Apple Maps.
 *  - Web      : react-native-maps TIDAK didukung di web / browser.
 *    Jika aplikasi dijalankan di web, komponen menampilkan pesan
 *    "Peta tidak tersedia di platform web."
 *
 * Aturan: tidak mencetak koordinat ke console; tidak menyimpan API key di kode;
 * accessibility label, role, dan tap target ≥ 44×44 di setiap elemen interaktif.
=======
 * peta.tsx — Halaman Peta Kampus KampusMarket
 *
 * Rute: /peta
 * Menampilkan:
 *  - Kartu informasi pusat kampus (koordinat & radius geofence)
 *  - Lingkaran geofence semi-transparan yang dirender dengan View murni
 *  - Lencana "Dalam Area Geofence" / "Di Luar Area" berdasarkan useCampusGeofence
 *  - Jarak real-time ke pusat kampus
 *
 * Catatan: MapView (react-native-maps) TIDAK digunakan karena belum ada di
 * dependensi proyek. Peta digantikan dengan panel info & visualisasi radius
 * berbasis View yang terus diperbarui oleh useCampusGeofence (foreground).
 *
 * Aksesibilitas : accessibilityLabel, accessibilityRole, tap target minimal 44×44.
 * Keamanan      : tidak mencetak koordinat ke console.
>>>>>>> d4c9beaf4f500f350d20df7634412eda3f63c89c
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
<<<<<<< HEAD
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
=======
import {
>>>>>>> d4c9beaf4f500f350d20df7634412eda3f63c89c
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

<<<<<<< HEAD
import { CAMPUS_CENTER } from '@/constants/campus';
import {
  getCurrentLocation,
  LOCATION_ERROR_MESSAGES,
  LocationCoordinates,
  LocationError,
  LocationErrorKind,
  requestLocationPermission,
} from '@/services/locationService';

// react-native-maps tidak tersedia di web — guard platform
let MapView: any = null;
let Marker: any = null;
if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Marker = Maps.Marker;
}

// ─── Konstanta kamera ────────────────────────────────────────────────────────

/** Delta lintang/bujur awal (± ~550 m). Zoom awal moderat. */
const REGION_DELTA = 0.005;

/** Delta untuk tampilan setelah lokasi didapat (± ~220 m). Lebih dekat. */
const REGION_DELTA_CLOSE = 0.002;

/** Durasi animasi kamera dalam milidetik */
const CAMERA_ANIM_MS = 800;

/** Langkah altitude (meter) untuk zoom + dan - */
const ZOOM_STEP = 500;

// ─── Komponen Utama ───────────────────────────────────────────────────────────

export default function PetaScreen() {
  const router = useRouter();
  const mapRef = useRef<any>(null);

  // ── State ─────────────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [coords, setCoords] = useState<LocationCoordinates | null>(null);
  const [error, setError] = useState<{
    kind: LocationErrorKind;
    message: string;
  } | null>(null);

  /** Altitude kamera saat ini untuk kontrol zoom + / - */
  const altitudeRef = useRef(2000);

  // ── Ambil lokasi pengguna ────────────────────────────────────────────────
  const fetchLocation = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const permission = await requestLocationPermission();

      if (permission === 'blocked') {
        setError({
          kind: 'permission_blocked',
          message: LOCATION_ERROR_MESSAGES.permission_blocked,
        });
        return;
      }
      if (permission === 'denied') {
        setError({
          kind: 'permission_denied',
          message: LOCATION_ERROR_MESSAGES.permission_denied,
        });
        return;
      }

      const location = await getCurrentLocation();
      setCoords(location);
    } catch (err) {
      if (err instanceof LocationError) {
        setError({ kind: err.kind, message: err.message });
      } else {
        setError({
          kind: 'position_unavailable',
          message: LOCATION_ERROR_MESSAGES.position_unavailable,
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Ambil lokasi saat mount
  useEffect(() => {
    fetchLocation();
  }, [fetchLocation]);

  // Animasikan kamera ke posisi pengguna setelah koordinat tersedia
  useEffect(() => {
    if (!coords || !mapRef.current) return;

    mapRef.current.animateToRegion(
      {
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: REGION_DELTA_CLOSE,
        longitudeDelta: REGION_DELTA_CLOSE,
      },
      CAMERA_ANIM_MS
    );
  }, [coords]);

  // ── Handler: Pusatkan kamera ke posisi pengguna ──────────────────────────
  const handleCenter = useCallback(() => {
    if (!coords || !mapRef.current) return;
    mapRef.current.animateToRegion(
      {
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: REGION_DELTA_CLOSE,
        longitudeDelta: REGION_DELTA_CLOSE,
      },
      CAMERA_ANIM_MS
    );
  }, [coords]);

  // ── Handler: Zoom In (+) ─────────────────────────────────────────────────
  const handleZoomIn = useCallback(() => {
    if (!mapRef.current) return;
    const newAlt = Math.max(100, altitudeRef.current - ZOOM_STEP);
    altitudeRef.current = newAlt;
    mapRef.current.animateCamera({ altitude: newAlt }, { duration: 400 });
  }, []);

  // ── Handler: Zoom Out (-) ────────────────────────────────────────────────
  const handleZoomOut = useCallback(() => {
    if (!mapRef.current) return;
    const newAlt = Math.min(50000, altitudeRef.current + ZOOM_STEP);
    altitudeRef.current = newAlt;
    mapRef.current.animateCamera({ altitude: newAlt }, { duration: 400 });
  }, []);

  // ─── Platform web: tampilkan pesan informatif ─────────────────────────────
  if (Platform.OS === 'web') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" />
        <Header onBack={() => router.back()} />
        <View
          style={styles.unsupportedContainer}
          accessibilityRole="alert"
          accessibilityLabel="Peta tidak tersedia di platform web. Gunakan aplikasi mobile."
        >
          <Ionicons name="map-outline" size={56} color="#CBD5E1" importantForAccessibility="no" />
          <Text style={styles.unsupportedTitle} importantForAccessibility="no">
            Peta Tidak Tersedia
          </Text>
          <Text style={styles.unsupportedSubtitle} importantForAccessibility="no">
            Fitur peta hanya tersedia di aplikasi mobile (Android & iOS).{'\n'}
            Buka aplikasi di perangkat fisik atau emulator untuk melihat peta.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ─── Render utama (iOS & Android) ────────────────────────────────────────
  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      {/* ── MapView Layar Penuh ──────────────────────────────────────────── */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: CAMPUS_CENTER.latitude,
          longitude: CAMPUS_CENTER.longitude,
          latitudeDelta: REGION_DELTA,
          longitudeDelta: REGION_DELTA,
        }}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass
        accessibilityLabel="Peta lokasi pengguna"
        accessibilityHint="Peta interaktif menampilkan posisi Anda saat ini"
      >
        {/* Marker posisi pengguna */}
        {coords && (
          <Marker
            coordinate={{
              latitude: coords.latitude,
              longitude: coords.longitude,
            }}
            title="Lokasi Saya"
            description={`Lat ${coords.latitude.toFixed(6)} · Lng ${coords.longitude.toFixed(6)}`}
            pinColor="#1D4ED8"
          />
        )}
      </MapView>

      {/* ── SafeArea wrapper untuk elemen UI di atas peta ───────────────── */}
      <SafeAreaView style={styles.overlay} pointerEvents="box-none">

        {/* Header dengan tombol Kembali */}
        <Header onBack={() => router.back()} />

        {/* Kartu info koordinat */}
        {coords && !loading && (
          <View
            style={styles.infoCard}
            accessibilityRole="text"
            accessibilityLabel={
              `Lokasi Saya — Latitude ${coords.latitude.toFixed(6)}, ` +
              `Longitude ${coords.longitude.toFixed(6)}`
            }
          >
            <View style={styles.infoCardRow} importantForAccessibility="no">
              <Ionicons name="location" size={16} color="#1D4ED8" importantForAccessibility="no" />
              <Text style={styles.infoCardTitle} importantForAccessibility="no">
                Lokasi Saya
              </Text>
            </View>
            <View style={styles.infoCardCoords} importantForAccessibility="no">
              <Text style={styles.infoCardLabel} importantForAccessibility="no">Lat</Text>
              <Text style={styles.infoCardValue} importantForAccessibility="no">
                {coords.latitude.toFixed(6)}
              </Text>
              <Text style={[styles.infoCardLabel, { marginLeft: 12 }]} importantForAccessibility="no">
                Lng
              </Text>
              <Text style={styles.infoCardValue} importantForAccessibility="no">
                {coords.longitude.toFixed(6)}
              </Text>
            </View>
          </View>
        )}

        {/* Loading overlay */}
        {loading && (
          <View
            style={styles.loadingCard}
            accessibilityRole="progressbar"
            accessibilityLabel="Sedang mengambil lokasi perangkat"
          >
            <ActivityIndicator size="small" color="#1D4ED8" importantForAccessibility="no" />
            <Text style={styles.loadingText} importantForAccessibility="no">
              Mengambil lokasi…
            </Text>
          </View>
        )}

        {/* Error overlay */}
        {error && !loading && (
          <View
            style={styles.errorCard}
            accessibilityRole="alert"
            accessibilityLabel={`Gagal mengambil lokasi. ${error.message}`}
          >
            <Ionicons
              name="alert-circle-outline"
              size={20}
              color="#DC2626"
              importantForAccessibility="no"
            />
            <Text style={styles.errorText} importantForAccessibility="no">
              {error.kind === 'permission_blocked'
                ? 'Izin lokasi diblokir'
                : error.kind === 'services_disabled'
                  ? 'GPS tidak aktif'
                  : 'Gagal mengambil lokasi'}
            </Text>
            <Pressable
              style={({ pressed }) => [styles.retryButton, pressed && styles.buttonPressed]}
              onPress={fetchLocation}
              accessibilityRole="button"
              accessibilityLabel="Coba Lagi"
              accessibilityHint="Ketuk untuk mencoba mengambil lokasi kembali"
            >
              <Text style={styles.retryText} importantForAccessibility="no">
                Coba Lagi
              </Text>
            </Pressable>
          </View>
        )}

        {/* Tombol kontrol peta (kanan bawah) */}
        <View style={styles.controls} pointerEvents="box-none">
          {/* Zoom In */}
          <Pressable
            style={({ pressed }) => [styles.controlBtn, pressed && styles.buttonPressed]}
            onPress={handleZoomIn}
            accessibilityRole="button"
            accessibilityLabel="Zoom in peta"
            accessibilityHint="Memperbesar tampilan peta"
          >
            <Ionicons name="add" size={22} color="#1D4ED8" importantForAccessibility="no" />
          </Pressable>

          <View style={styles.controlDivider} importantForAccessibility="no" />

          {/* Zoom Out */}
          <Pressable
            style={({ pressed }) => [styles.controlBtn, pressed && styles.buttonPressed]}
            onPress={handleZoomOut}
            accessibilityRole="button"
            accessibilityLabel="Zoom out peta"
            accessibilityHint="Memperkecil tampilan peta"
          >
            <Ionicons name="remove" size={22} color="#1D4ED8" importantForAccessibility="no" />
          </Pressable>

          <View style={styles.controlDivider} importantForAccessibility="no" />

          {/* Pusatkan */}
          <Pressable
            style={({ pressed }) => [
              styles.controlBtn,
              pressed && styles.buttonPressed,
              (!coords || loading) && styles.buttonDisabled,
            ]}
            onPress={handleCenter}
            disabled={!coords || loading}
            accessibilityRole="button"
            accessibilityLabel="Pusatkan peta ke lokasi saya"
            accessibilityHint="Memindahkan tampilan peta kembali ke posisi Anda"
            accessibilityState={{ disabled: !coords || loading }}
          >
            <Ionicons name="locate" size={20} color="#1D4ED8" importantForAccessibility="no" />
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

// ─── Sub-komponen: Header ─────────────────────────────────────────────────────

function Header({ onBack }: { onBack: () => void }) {
  return (
    <View style={styles.header}>
      <Pressable
        style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Kembali"
        accessibilityHint="Ketuk untuk kembali ke halaman Lokasi Saya"
      >
        <Ionicons name="arrow-back" size={20} color="#1D4ED8" importantForAccessibility="no" />
        <Text style={styles.backButtonText} importantForAccessibility="no">
          Kembali
        </Text>
      </Pressable>

      <Text style={styles.headerTitle} accessibilityRole="header">
        Peta Lokasi
      </Text>

      {/* Spacer simetris agar judul benar-benar di tengah */}
      <View style={styles.headerSpacer} importantForAccessibility="no" />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#E2E8F0',
  },
=======
import { CAMPUS_CENTER, CAMPUS_NAME, CAMPUS_RADIUS_M } from '@/constants/campus';
import { useCampusGeofence } from '@/hooks/useCampusGeofence';

// ── Ukuran visualisasi lingkaran geofence ──────────────────────────────────────
const CIRCLE_SIZE = 200; // diameter tampilan (dp)

export default function PetaScreen() {
  const router = useRouter();
  const geofence = useCampusGeofence();
  const isInside = geofence.status === 'inside';

  // Hitung skala dot posisi: radius tampilan / CAMPUS_RADIUS_M
  // Bila jarak > CAMPUS_RADIUS_M, dot tetap di tepi lingkaran
  const visualRadius = CIRCLE_SIZE / 2;
  const dotOffset =
    geofence.distance !== null
      ? Math.min(geofence.distance / CAMPUS_RADIUS_M, 1) * visualRadius
      : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Pressable
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
          accessibilityHint="Ketuk untuk kembali ke halaman sebelumnya"
        >
          <Ionicons
            name="arrow-back"
            size={20}
            color="#1D4ED8"
            importantForAccessibility="no"
          />
          <Text style={styles.backButtonText} importantForAccessibility="no">
            Kembali
          </Text>
        </Pressable>

        <Text style={styles.headerTitle} accessibilityRole="header">
          Peta Kampus
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      {/* ── Lencana "Dalam Area Geofence" ──────────────────────────────────── */}
      {isInside && (
        <View
          style={styles.geofenceBadgeBar}
          accessibilityRole="text"
          accessibilityLabel={`Anda berada dalam area geofence ${CAMPUS_NAME}`}
        >
          <Ionicons
            name="checkmark-circle"
            size={16}
            color="#15803D"
            importantForAccessibility="no"
          />
          <Text style={styles.geofenceBadgeText} importantForAccessibility="no">
            Dalam Area Geofence
            {geofence.distance !== null
              ? ` · ${geofence.distance.toLocaleString('id-ID')} m`
              : ''}
          </Text>
        </View>
      )}

      <View style={styles.content}>
        {/* ── Visualisasi lingkaran geofence ───────────────────────────────── */}
        <View
          style={styles.radarSection}
          accessibilityRole="image"
          accessibilityLabel={`Visualisasi area geofence kampus. Radius ${CAMPUS_RADIUS_M} meter.${geofence.distance !== null ? ` Jarak Anda: ${geofence.distance} meter.` : ''}`}
        >
          {/* Lingkaran luar (geofence border) */}
          <View
            style={[
              styles.geofenceCircle,
              isInside
                ? styles.geofenceCircleInside
                : geofence.status === 'outside'
                  ? styles.geofenceCircleOutside
                  : styles.geofenceCircleUnknown,
            ]}
            importantForAccessibility="no"
          >
            {/* Lingkaran tengah — isi semi-transparan */}
            <View
              style={[
                styles.geofenceCircleFill,
                isInside
                  ? styles.geofenceCircleFillInside
                  : geofence.status === 'outside'
                    ? styles.geofenceCircleFillOutside
                    : styles.geofenceCircleFillUnknown,
              ]}
            />

            {/* Dot posisi pengguna (bila data tersedia) */}
            {dotOffset !== null && (
              <View
                style={[
                  styles.userDot,
                  isInside ? styles.userDotInside : styles.userDotOutside,
                  {
                    // Proyeksikan ke selatan (arah bawah) sebagai default arah
                    transform: [{ translateY: dotOffset }],
                  },
                ]}
              />
            )}

            {/* Ikon kampus di tengah */}
            <Ionicons
              name="business"
              size={28}
              color={isInside ? '#15803D' : '#1D4ED8'}
              importantForAccessibility="no"
            />
          </View>

          {/* Label radius */}
          <Text style={styles.radarLabel} importantForAccessibility="no">
            Radius: {CAMPUS_RADIUS_M} m
          </Text>
        </View>

        {/* ── Status badge besar ───────────────────────────────────────────── */}
        <View
          style={[
            styles.statusCard,
            isInside
              ? styles.statusCardInside
              : geofence.status === 'outside'
                ? styles.statusCardOutside
                : styles.statusCardUnknown,
          ]}
          accessibilityRole="summary"
          accessibilityLabel={`Status: ${
            isInside ? 'Dalam Area Kampus' : geofence.status === 'outside' ? 'Di Luar Area Kampus' : 'Memantau posisi'
          }. Jarak ${geofence.distance !== null ? `${geofence.distance} meter` : 'belum diketahui'}.`}
        >
          <Ionicons
            name={
              isInside
                ? 'checkmark-circle'
                : geofence.status === 'outside'
                  ? 'close-circle'
                  : 'help-circle-outline'
            }
            size={32}
            color={
              isInside ? '#15803D' : geofence.status === 'outside' ? '#B45309' : '#475569'
            }
            importantForAccessibility="no"
          />
          <View style={styles.statusCardText} importantForAccessibility="no">
            <Text style={[styles.statusTitle,
              isInside ? styles.statusTitleInside
              : geofence.status === 'outside' ? styles.statusTitleOutside
              : styles.statusTitleUnknown]}>
              {isInside
                ? 'Dalam Area Kampus'
                : geofence.status === 'outside'
                  ? 'Di Luar Area Kampus'
                  : 'Memantau Posisi…'}
            </Text>
            <Text style={styles.statusSubtitle}>
              {geofence.distance !== null
                ? `${geofence.distance.toLocaleString('id-ID')} m dari pusat ${CAMPUS_NAME}`
                : 'Menunggu data GPS…'}
            </Text>
          </View>
        </View>

        {/* ── Info pusat kampus ────────────────────────────────────────────── */}
        <View
          style={styles.infoCard}
          accessibilityRole="text"
          accessibilityLabel={`Pusat kampus: Latitude ${CAMPUS_CENTER.latitude}, Longitude ${CAMPUS_CENTER.longitude}. Radius geofence: ${CAMPUS_RADIUS_M} meter.`}
        >
          <Text style={styles.infoCardTitle} importantForAccessibility="no">
            Pusat {CAMPUS_NAME}
          </Text>

          <View style={styles.infoRow} importantForAccessibility="no">
            <Text style={styles.infoLabel}>Latitude</Text>
            <Text style={styles.infoValue}>{CAMPUS_CENTER.latitude.toFixed(6)}</Text>
          </View>
          <View style={styles.infoRow} importantForAccessibility="no">
            <Text style={styles.infoLabel}>Longitude</Text>
            <Text style={styles.infoValue}>{CAMPUS_CENTER.longitude.toFixed(6)}</Text>
          </View>
          <View style={[styles.infoRow, styles.infoRowLast]} importantForAccessibility="no">
            <Text style={styles.infoLabel}>Radius Geofence</Text>
            <Text style={styles.infoValue}>{CAMPUS_RADIUS_M} m</Text>
          </View>
        </View>

        {/* Error geofence */}
        {geofence.error && (
          <View
            style={styles.errorBar}
            accessibilityRole="alert"
            accessibilityLabel={`Error geofence: ${geofence.error}`}
          >
            <Ionicons
              name="alert-circle-outline"
              size={16}
              color="#DC2626"
              importantForAccessibility="no"
            />
            <Text style={styles.errorBarText} importantForAccessibility="no">
              {geofence.error}
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

// ─── StyleSheet ───────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
>>>>>>> d4c9beaf4f500f350d20df7634412eda3f63c89c
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
<<<<<<< HEAD
  // Overlay transparan di atas MapView
  overlay: {
    flex: 1,
  },
=======
>>>>>>> d4c9beaf4f500f350d20df7634412eda3f63c89c

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  headerSpacer: {
    minWidth: 84,
  },

<<<<<<< HEAD
  // Kartu info koordinat (pojok kiri atas, di bawah header)
  infoCard: {
    alignSelf: 'flex-start',
    margin: 12,
    backgroundColor: '#FFFFFFEE',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
    gap: 6,
  },
  infoCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  infoCardCoords: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoCardLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  infoCardValue: {
    fontSize: 12,
=======
  // Lencana "Dalam Area Geofence"
  geofenceBadgeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#86EFAC',
  },
  geofenceBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#15803D',
  },

  content: {
    flex: 1,
    padding: 16,
    gap: 16,
  },

  // Radar / lingkaran visualisasi
  radarSection: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  geofenceCircle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  geofenceCircleInside: {
    borderColor: '#16A34A',
  },
  geofenceCircleOutside: {
    borderColor: '#D97706',
  },
  geofenceCircleUnknown: {
    borderColor: '#94A3B8',
  },
  geofenceCircleFill: {
    position: 'absolute',
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
  },
  geofenceCircleFillInside: {
    backgroundColor: 'rgba(22, 163, 74, 0.10)',
  },
  geofenceCircleFillOutside: {
    backgroundColor: 'rgba(217, 119, 6, 0.08)',
  },
  geofenceCircleFillUnknown: {
    backgroundColor: 'rgba(29, 78, 216, 0.06)',
  },
  userDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  userDotInside: {
    backgroundColor: '#16A34A',
  },
  userDotOutside: {
    backgroundColor: '#D97706',
  },
  radarLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },

  // Kartu status
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  statusCardInside: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  statusCardOutside: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  statusCardUnknown: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
  },
  statusCardText: {
    flex: 1,
    gap: 2,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  statusTitleInside: {
    color: '#15803D',
  },
  statusTitleOutside: {
    color: '#B45309',
  },
  statusTitleUnknown: {
    color: '#475569',
  },
  statusSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },

  // Info pusat kampus
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  infoCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  infoValue: {
    fontSize: 14,
>>>>>>> d4c9beaf4f500f350d20df7634412eda3f63c89c
    fontWeight: '700',
    color: '#0F172A',
    fontVariant: ['tabular-nums'],
  },

<<<<<<< HEAD
  // Loading
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    margin: 12,
    backgroundColor: '#FFFFFFEE',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1D4ED8',
  },

  // Error
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    margin: 12,
    backgroundColor: '#FEF2F2EE',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#DC2626',
  },
  retryButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Tombol kontrol peta (kanan bawah)
  controls: {
    position: 'absolute',
    right: 14,
    bottom: 36,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'hidden',
  },
  controlBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },

  // Platform web: pesan tidak tersedia
  unsupportedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
    backgroundColor: '#F8FAFC',
  },
  unsupportedTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  unsupportedSubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
  },

  // Shared
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  buttonDisabled: {
    opacity: 0.4,
=======
  // Error bar
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorBarText: {
    flex: 1,
    fontSize: 12,
    color: '#DC2626',
    lineHeight: 17,
  },

  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
>>>>>>> d4c9beaf4f500f350d20df7634412eda3f63c89c
  },
});
