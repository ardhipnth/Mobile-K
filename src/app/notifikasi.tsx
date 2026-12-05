/**
 * notifikasi.tsx — Halaman "Notifikasi" KampusMarket
 *
 * Rute: /notifikasi (di luar grup (tabs) dan (auth))
 * Dibuka melalui tombol "Notifikasi" di halaman Profil.
 *
 * Fitur:
 *  - Header dengan tombol "Kembali"
 *  - Kartu "Status Notifikasi": dukungan perangkat, status izin, dan status pendaftaran
 *  - Tombol "Daftarkan Perangkat": jalankan registerForPush() lalu saveTokenToServer()
 *  - Tampilan token dengan Text selectable agar bisa disalin lewat tekan lama
 *  - Penanganan state loading (ActivityIndicator), error (pesan + "Coba Lagi"),
 *    izin diblokir ("Buka Pengaturan" via Linking.openSettings()), dan tidak didukung
 *    (Expo Go / emulator tanpa crash)
 *
 * Keamanan: tidak pernah mencetak token atau data sensitif ke console.
 * Aksesibilitas: accessibilityLabel, accessibilityRole, tap target minimal 44x44.
 */

import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  isPushSupported,
  PushSupportResult,
  registerForPush,
  RegisterPushStatus,
  saveTokenToServer,
} from '@/services/notificationService';
import { ApiError } from '@/utils/apiError';

type PermissionDisplayStatus = 'unknown' | RegisterPushStatus;

interface ReceivedNotificationSummary {
  title: string;
  body: string;
  receivedAt: string;
}

function getPermissionLabel(status: PermissionDisplayStatus): string {
  switch (status) {
    case 'granted':
      return 'Diizinkan';
    case 'denied':
      return 'Ditolak';
    case 'blocked':
      return 'Diblokir';
    case 'unsupported':
      return 'Tidak tersedia';
    default:
      return 'Belum diperiksa';
  }
}

export default function NotifikasiScreen() {
  const router = useRouter();

  const [supportInfo] = useState<PushSupportResult>(() => isPushSupported());
  const [permissionStatus, setPermissionStatus] =
    useState<PermissionDisplayStatus>(() =>
      supportInfo.supported ? 'unknown' : 'unsupported'
    );
  const [token, setToken] = useState<string | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastNotification, setLastNotification] =
    useState<ReceivedNotificationSummary | null>(null);

  // Periksa status izin awal secara aman tanpa meminta dialog paksa
  useEffect(() => {
    if (!supportInfo.supported) {
      setPermissionStatus('unsupported');
      return;
    }

    let isMounted = true;
    (async () => {
      try {
        const perm = await Notifications.getPermissionsAsync();
        if (!isMounted) return;
        if (perm.granted || perm.status === 'granted') {
          setPermissionStatus('granted');
        } else if (perm.canAskAgain === false) {
          setPermissionStatus('blocked');
        } else {
          setPermissionStatus('denied');
        }
      } catch {
        // Biarkan status tetap 'unknown' bila pemeriksaan awal gagal
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [supportInfo.supported]);

  // Dengarkan notifikasi yang masuk saat halaman aktif (hanya bila push didukung)
  useEffect(() => {
    const pushSupport = isPushSupported();
    if (
      !pushSupport.supported ||
      typeof Notifications?.addNotificationReceivedListener !== 'function'
    ) {
      return;
    }

    const subscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        const content = notification.request.content;
        const title = content.title?.trim() || 'Notifikasi Masuk';
        const body = content.body?.trim() || 'Tidak ada isi pesan.';
        const rawDate = notification.date;
        const timestampMs =
          typeof rawDate === 'number' && rawDate > 0
            ? rawDate < 1_000_000_000_000
              ? rawDate * 1000
              : rawDate
            : Date.now();
        const receivedAt = new Date(timestampMs).toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });

        setLastNotification({
          title,
          body,
          receivedAt,
        });
      }
    );

    return () => {
      subscription.remove();
    };
  }, []);

  // ── Handler: Daftarkan Perangkat (registerForPush → saveTokenToServer) ──────
  const handleRegisterDevice = useCallback(async () => {
    if (loading) return;

    setLoading(true);
    setErrorMessage(null);

    try {
      const result = await registerForPush();
      setPermissionStatus(result.status);

      if (result.status === 'unsupported') {
        setIsRegistered(false);
        setToken(null);
        return;
      }

      if (result.status === 'blocked' || result.status === 'denied') {
        setIsRegistered(false);
        setErrorMessage(
          result.reason ??
            'Izin notifikasi belum diberikan. Silakan izinkan notifikasi untuk melanjutkan.'
        );
        return;
      }

      if (!result.token) {
        setIsRegistered(false);
        setErrorMessage('Gagal mendapatkan token notifikasi perangkat.');
        return;
      }

      setToken(result.token);

      // Simpan token ke Supabase
      await saveTokenToServer(result.token);
      setIsRegistered(true);
    } catch (err) {
      setIsRegistered(false);
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error && err.message.trim()) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          'Gagal mendaftarkan perangkat untuk notifikasi. Silakan coba lagi.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [loading]);

  const handleOpenSettings = useCallback(() => {
    if (Platform.OS !== 'web') {
      Linking.openSettings();
    }
  }, []);

  const isBlocked = permissionStatus === 'blocked';
  const isUnsupported = !supportInfo.supported || permissionStatus === 'unsupported';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.screenContainer}>
        {/* ── Header dengan tombol Kembali ──────────────────────────────── */}
        <View style={styles.header}>
          <Pressable
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            accessibilityHint="Ketuk untuk kembali ke halaman Profil"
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
            Notifikasi
          </Text>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* ── Banner Penjelasan Singkat ────────────────────────────────── */}
          <View
            style={styles.infoBanner}
            accessibilityRole="text"
            accessibilityLabel="Aktifkan notifikasi untuk menerima kabar terbaru tentang pesan dan barang kampus."
          >
            <View style={styles.infoIconCircle} importantForAccessibility="no">
              <Ionicons
                name="notifications-outline"
                size={22}
                color="#1D4ED8"
                importantForAccessibility="no"
              />
            </View>
            <Text style={styles.infoBannerText} importantForAccessibility="no">
              Daftarkan perangkatmu agar dapat menerima pemberitahuan pesan baru
              dan pembaruan transaksi di KampusMarket.
            </Text>
          </View>

          {/* ── Penjelasan Khusus Bila Tidak Didukung (Expo Go / Emulator) ── */}
          {isUnsupported && (
            <View
              style={styles.unsupportedCard}
              accessibilityRole="alert"
              accessibilityLabel={`Perangkat tidak mendukung notifikasi. ${supportInfo.reason ?? ''}`}
            >
              <Ionicons
                name="information-circle-outline"
                size={24}
                color="#1E40AF"
                importantForAccessibility="no"
              />
              <View style={styles.unsupportedTextWrap}>
                <Text style={styles.unsupportedTitle} importantForAccessibility="no">
                  Tidak Didukung di Lingkungan Ini
                </Text>
                <Text style={styles.unsupportedDesc} importantForAccessibility="no">
                  {supportInfo.reason ??
                    'Push notification tidak tersedia di lingkungan saat ini.'}
                </Text>
              </View>
            </View>
          )}

          {/* ── Kartu "Status Notifikasi" ───────────────────────────────── */}
          <View
            style={styles.statusCard}
            accessibilityRole="summary"
            accessibilityLabel={`Status Notifikasi: Dukungan perangkat ${supportInfo.supported ? 'Didukung' : 'Tidak didukung'}, status izin ${getPermissionLabel(permissionStatus)}, status pendaftaran ${isRegistered ? 'Terdaftar' : 'Belum terdaftar'}`}
          >
            <View style={styles.cardHeaderRow} importantForAccessibility="no">
              <View style={styles.cardTitleGroup}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color="#1D4ED8"
                  importantForAccessibility="no"
                />
                <Text style={styles.cardTitle}>Status Notifikasi</Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  isRegistered ? styles.statusBadgeReady : styles.statusBadgePending,
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    isRegistered
                      ? styles.statusBadgeTextReady
                      : styles.statusBadgeTextPending,
                  ]}
                >
                  {isRegistered ? 'Terdaftar' : 'Belum terdaftar'}
                </Text>
              </View>
            </View>

            {/* Baris 1: Dukungan perangkat */}
            <View style={styles.detailRow} importantForAccessibility="no">
              <Text style={styles.detailLabel}>Dukungan Perangkat</Text>
              <Text
                style={[
                  styles.detailValue,
                  !supportInfo.supported && styles.detailValueMuted,
                ]}
              >
                {supportInfo.supported ? 'Didukung' : 'Tidak didukung'}
              </Text>
            </View>

            {/* Baris 2: Status izin */}
            <View style={styles.detailRow} importantForAccessibility="no">
              <Text style={styles.detailLabel}>Status Izin</Text>
              <Text
                style={[
                  styles.detailValue,
                  permissionStatus === 'granted' && styles.detailValueSuccess,
                  (permissionStatus === 'denied' || permissionStatus === 'blocked') &&
                    styles.detailValueDanger,
                ]}
              >
                {getPermissionLabel(permissionStatus)}
              </Text>
            </View>

            {/* Baris 3: Status pendaftaran */}
            <View
              style={[styles.detailRow, styles.detailRowLast]}
              importantForAccessibility="no"
            >
              <Text style={styles.detailLabel}>Status Pendaftaran</Text>
              <Text
                style={[
                  styles.detailValue,
                  isRegistered && styles.detailValueSuccess,
                ]}
              >
                {isRegistered ? 'Terdaftar' : 'Belum terdaftar'}
              </Text>
            </View>
          </View>

          {/* ── Kartu "Notifikasi Terakhir" ─────────────────────────────── */}
          <View
            style={styles.lastNotifCard}
            accessibilityRole="summary"
            accessibilityLiveRegion="polite"
            accessibilityLabel={
              lastNotification
                ? `Notifikasi Terakhir: ${lastNotification.title}. ${lastNotification.body}. Diterima pukul ${lastNotification.receivedAt}`
                : 'Notifikasi Terakhir: Belum ada notifikasi'
            }
          >
            <View style={styles.cardHeaderRow} importantForAccessibility="no">
              <View style={styles.cardTitleGroup}>
                <Ionicons
                  name="mail-open-outline"
                  size={20}
                  color="#1D4ED8"
                  importantForAccessibility="no"
                />
                <Text style={styles.cardTitle}>Notifikasi Terakhir</Text>
              </View>
              {lastNotification && (
                <View style={styles.receivedTimeBadge}>
                  <Text style={styles.receivedTimeBadgeText}>
                    {lastNotification.receivedAt}
                  </Text>
                </View>
              )}
            </View>

            {lastNotification ? (
              <View style={styles.lastNotifContent} importantForAccessibility="no">
                <Text style={styles.lastNotifTitle}>{lastNotification.title}</Text>
                <Text style={styles.lastNotifBody}>{lastNotification.body}</Text>
                <View style={styles.lastNotifMetaRow}>
                  <Ionicons
                    name="time-outline"
                    size={14}
                    color="#64748B"
                    importantForAccessibility="no"
                  />
                  <Text style={styles.lastNotifTime}>
                    Diterima pukul {lastNotification.receivedAt}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.lastNotifEmpty} importantForAccessibility="no">
                <Ionicons
                  name="notifications-off-outline"
                  size={22}
                  color="#94A3B8"
                  importantForAccessibility="no"
                />
                <Text style={styles.lastNotifEmptyText}>
                  Belum ada notifikasi
                </Text>
              </View>
            )}
          </View>

          {/* ── State Loading ───────────────────────────────────────────── */}
          {loading && (
            <View
              style={styles.feedbackCard}
              accessibilityRole="progressbar"
              accessibilityLabel="Sedang mendaftarkan perangkat untuk notifikasi"
            >
              <ActivityIndicator size="large" color="#1D4ED8" />
              <Text style={styles.loadingText} importantForAccessibility="no">
                Memproses izin dan mendaftarkan token perangkat...
              </Text>
            </View>
          )}

          {/* ── State Error (atau Izin Diblokir) ────────────────────────── */}
          {!loading && errorMessage && (
            <View
              style={styles.errorCard}
              accessibilityRole="alert"
              accessibilityLabel={`Terjadi kendala. ${errorMessage}`}
            >
              <Ionicons
                name={isBlocked ? 'lock-closed-outline' : 'alert-circle-outline'}
                size={36}
                color="#DC2626"
                importantForAccessibility="no"
              />
              <Text style={styles.errorTitle} importantForAccessibility="no">
                {isBlocked ? 'Izin Notifikasi Diblokir' : 'Pendaftaran Gagal'}
              </Text>
              <Text style={styles.errorMessage} importantForAccessibility="no">
                {errorMessage}
              </Text>

              {isBlocked ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={handleOpenSettings}
                  accessibilityRole="button"
                  accessibilityLabel="Buka Pengaturan"
                  accessibilityHint="Membuka pengaturan sistem untuk mengaktifkan izin notifikasi"
                >
                  <Ionicons
                    name="settings-outline"
                    size={18}
                    color="#FFFFFF"
                    importantForAccessibility="no"
                  />
                  <Text style={styles.secondaryButtonText} importantForAccessibility="no">
                    Buka Pengaturan
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={handleRegisterDevice}
                  accessibilityRole="button"
                  accessibilityLabel="Coba Lagi"
                  accessibilityHint="Ketuk untuk mengulang pendaftaran perangkat"
                >
                  <Ionicons
                    name="refresh"
                    size={18}
                    color="#FFFFFF"
                    importantForAccessibility="no"
                  />
                  <Text style={styles.secondaryButtonText} importantForAccessibility="no">
                    Coba Lagi
                  </Text>
                </Pressable>
              )}
            </View>
          )}

          {/* ── Kartu Token (Data) — Text dengan prop selectable ────────── */}
          {!loading && token && (
            <View
              style={styles.tokenCard}
              accessibilityRole="summary"
              accessibilityLabel="Expo Push Token perangkat tersedia. Tekan lama pada token untuk menyalin."
            >
              <View style={styles.tokenHeader} importantForAccessibility="no">
                <Text style={styles.tokenTitle}>Expo Push Token</Text>
                <Text style={styles.tokenHint}>Tekan lama untuk menyalin</Text>
              </View>
              <View style={styles.tokenBox}>
                <Text
                  selectable
                  style={styles.tokenText}
                  accessibilityRole="text"
                  accessibilityLabel="Expo Push Token perangkat"
                >
                  {token}
                </Text>
              </View>
            </View>
          )}

          {/* ── Tombol Utama "Daftarkan Perangkat" ──────────────────────── */}
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.buttonPressed,
              (loading || isUnsupported) && styles.buttonDisabled,
            ]}
            onPress={handleRegisterDevice}
            disabled={loading || isUnsupported}
            accessibilityRole="button"
            accessibilityLabel={
              loading ? 'Sedang mendaftarkan perangkat' : 'Daftarkan Perangkat'
            }
            accessibilityHint="Meminta izin notifikasi dan menyimpan token perangkat ke server"
            accessibilityState={{
              busy: loading,
              disabled: loading || isUnsupported,
            }}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons
                name="notifications"
                size={20}
                color="#FFFFFF"
                importantForAccessibility="no"
              />
            )}
            <Text style={styles.primaryButtonText} importantForAccessibility="no">
              {loading ? 'Mendaftarkan...' : 'Daftarkan Perangkat'}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

// ─── StyleSheet (Tema Putih & Biru KampusMarket) ──────────────────────────────
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  screenContainer: {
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

  scrollContent: {
    padding: 16,
    paddingBottom: 36,
    gap: 16,
  },

  // Info banner
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  infoIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: '#1E3A8A',
    fontWeight: '500',
  },

  // Tidak didukung (Expo Go / emulator)
  unsupportedCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  unsupportedTextWrap: {
    flex: 1,
    gap: 4,
  },
  unsupportedTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  unsupportedDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: '#1E40AF',
  },

  // Kartu Status Notifikasi
  statusCard: {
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
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  cardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeReady: {
    backgroundColor: '#DBEAFE',
  },
  statusBadgePending: {
    backgroundColor: '#F1F5F9',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadgeTextReady: {
    color: '#1D4ED8',
  },
  statusBadgeTextPending: {
    color: '#475569',
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  detailRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  detailValueMuted: {
    color: '#64748B',
  },
  detailValueSuccess: {
    color: '#1D4ED8',
  },
  detailValueDanger: {
    color: '#DC2626',
  },

  // Kartu Notifikasi Terakhir
  lastNotifCard: {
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
  receivedTimeBadge: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  receivedTimeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  lastNotifContent: {
    gap: 6,
  },
  lastNotifTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  lastNotifBody: {
    fontSize: 13,
    lineHeight: 19,
    color: '#334155',
  },
  lastNotifMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  lastNotifTime: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  lastNotifEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  lastNotifEmptyText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },

  // Feedback loading & error
  feedbackCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
  },
  errorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    gap: 8,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#DC2626',
    textAlign: 'center',
    marginTop: 4,
  },
  errorMessage: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 8,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
    minHeight: 44,
    minWidth: 44,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Token card
  tokenCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 10,
  },
  tokenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tokenTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  tokenHint: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  tokenBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
  },
  tokenText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#0F172A',
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },

  // Tombol utama
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1D4ED8',
    minHeight: 48,
    minWidth: 44,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  buttonDisabled: {
    opacity: 0.55,
  },
});
