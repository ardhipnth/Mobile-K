/**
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
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CAMPUS_CENTER, CAMPUS_NAME, CAMPUS_RADIUS_M } from '@/constants/campus';
import { useCampusGeofence } from '@/hooks/useCampusGeofence';
import { useAppTheme } from '@/utils/appTheme';

// ── Ukuran visualisasi lingkaran geofence ──────────────────────────────────────
const CIRCLE_SIZE = 200; // diameter tampilan (dp)

export default function PetaScreen() {
  const { colors, isDark } = useAppTheme();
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
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <StatusBar barStyle={colors.statusBarStyle} />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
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
            color={colors.accentText}
            importantForAccessibility="no"
          />
          <Text
            style={[styles.backButtonText, { color: colors.accentText }]}
            importantForAccessibility="no"
          >
            Kembali
          </Text>
        </Pressable>

        <Text
          style={[styles.headerTitle, { color: colors.textPrimary }]}
          accessibilityRole="header"
        >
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
          <Text style={[styles.radarLabel, { color: colors.textMuted }]} importantForAccessibility="no">
            Radius: {CAMPUS_RADIUS_M} m
          </Text>
        </View>

        {/* ── Status badge besar ───────────────────────────────────────────── */}
        <View
          style={[
            styles.statusCard,
            isInside
              ? [
                  styles.statusCardInside,
                  isDark && { backgroundColor: '#052E16', borderColor: '#166534' },
                ]
              : geofence.status === 'outside'
                ? [
                    styles.statusCardOutside,
                    isDark && { backgroundColor: '#451A03', borderColor: '#B45309' },
                  ]
                : {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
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
              isInside
                ? isDark ? '#4ADE80' : '#15803D'
                : geofence.status === 'outside'
                  ? isDark ? '#FBBF24' : '#B45309'
                  : colors.textSecondary
            }
            importantForAccessibility="no"
          />
          <View style={styles.statusCardText} importantForAccessibility="no">
            <Text
              style={[
                styles.statusTitle,
                isInside
                  ? { color: isDark ? '#4ADE80' : '#15803D' }
                  : geofence.status === 'outside'
                    ? { color: isDark ? '#FBBF24' : '#B45309' }
                    : { color: colors.textPrimary },
              ]}
            >
              {isInside
                ? 'Dalam Area Kampus'
                : geofence.status === 'outside'
                  ? 'Di Luar Area Kampus'
                  : 'Memantau Posisi…'}
            </Text>
            <Text style={[styles.statusSubtitle, { color: colors.textSecondary }]}>
              {geofence.distance !== null
                ? `${geofence.distance.toLocaleString('id-ID')} m dari pusat ${CAMPUS_NAME}`
                : 'Menunggu data GPS…'}
            </Text>
          </View>
        </View>

        {/* ── Info pusat kampus ────────────────────────────────────────────── */}
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          accessibilityRole="text"
          accessibilityLabel={`Pusat kampus: Latitude ${CAMPUS_CENTER.latitude}, Longitude ${CAMPUS_CENTER.longitude}. Radius geofence: ${CAMPUS_RADIUS_M} meter.`}
        >
          <Text
            style={[styles.infoCardTitle, { color: colors.textMuted }]}
            importantForAccessibility="no"
          >
            Pusat {CAMPUS_NAME}
          </Text>

          <View
            style={[styles.infoRow, { borderBottomColor: colors.border }]}
            importantForAccessibility="no"
          >
            <Text style={[styles.infoLabel, { color: colors.textMuted }]}>Latitude</Text>
            <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
              {CAMPUS_CENTER.latitude.toFixed(6)}
            </Text>
          </View>
          <View
            style={[styles.infoRow, { borderBottomColor: colors.border }]}
            importantForAccessibility="no"
          >
            <Text style={[styles.infoLabel, { color: colors.textMuted }]}>Longitude</Text>
            <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
              {CAMPUS_CENTER.longitude.toFixed(6)}
            </Text>
          </View>
          <View style={[styles.infoRow, styles.infoRowLast]} importantForAccessibility="no">
            <Text style={[styles.infoLabel, { color: colors.textMuted }]}>Radius Geofence</Text>
            <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
              {CAMPUS_RADIUS_M} m
            </Text>
          </View>
        </View>

        {/* Error geofence */}
        {geofence.error && (
          <View
            style={[
              styles.errorBar,
              { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
            ]}
            accessibilityRole="alert"
            accessibilityLabel={`Error geofence: ${geofence.error}`}
          >
            <Ionicons
              name="alert-circle-outline"
              size={16}
              color={colors.danger}
              importantForAccessibility="no"
            />
            <Text
              style={[styles.errorBarText, { color: colors.danger }]}
              importantForAccessibility="no"
            >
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
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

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
    fontWeight: '700',
    color: '#0F172A',
    fontVariant: ['tabular-nums'],
  },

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
  },
});
