/**
 * Halaman Profil KampusMarket
 *
 * Menampilkan informasi akun pengguna yang login:
 *  - Avatar inisial (huruf pertama nama tampilan)
 *  - Nama tampilan dari state global + form ubah nama (maks 40 karakter)
 *  - Email dan status verifikasi NIM
 *  - Fitur aplikasi termasuk tombol Pengaturan (/settings)
 *  - Mendukung tema Terang/Gelap lewat useAppTheme
 *  - Tombol Logout dengan konfirmasi
 *
 * Aksesibilitas: setiap elemen interaktif punya accessibilityLabel,
 *   accessibilityRole, dan accessibilityHint. Tap target minimal 44x44.
 * Keamanan: token tidak ditampilkan di layar maupun console.
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomNav, TabKey } from '@/components/BottomNav';
import { useAuth } from '@/context/AuthContext';
import { useUserProfile } from '@/context/UserProfileContext';
import { useAppTheme } from '@/utils/appTheme';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { displayName, setDisplayName } = useUserProfile();
  const { colors, isDark } = useAppTheme();
  const router = useRouter();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [currentTab, setCurrentTab] = useState<TabKey>('profil');

  // State input ubah nama tampilan (langsung di komponen utama agar keyboard tidak menutup)
  const [nameInput, setNameInput] = useState(displayName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSavedMessage, setNameSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    setNameInput(displayName);
  }, [displayName]);

  // Ambil inisial nama tampilan (maks 2 huruf) untuk avatar
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  // ── Handler Simpan Nama Tampilan ───────────────────────────────────────────
  const handleSaveName = () => {
    const trimmed = nameInput.trim();
    if (trimmed.length === 0) {
      setNameError('Nama tampilan tidak boleh kosong.');
      setNameSavedMessage(null);
      return;
    }
    if (trimmed.length > 40) {
      setNameError('Nama tampilan maksimal 40 karakter.');
      setNameSavedMessage(null);
      return;
    }

    setNameError(null);
    setDisplayName(trimmed);
    setNameInput(trimmed);
    setNameSavedMessage('Nama tampilan berhasil diperbarui.');
  };

  // ── Handler Logout ─────────────────────────────────────────────────────────
  const handleLogout = () => {
    Alert.alert(
      'Keluar Akun',
      'Apakah kamu yakin ingin keluar dari KampusMarket?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: async () => {
            setIsLoggingOut(true);
            try {
              await logout();
              router.replace('/(auth)/login' as any);
            } finally {
              setIsLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  // ── Handler Navigasi Fitur ─────────────────────────────────────────────────
  const handleSettingsPress = () => {
    router.push('/settings' as any);
  };

  const handleSensorPress = () => {
    router.push('/(tabs)/sensor' as any);
  };

  const handleWishlistPress = () => {
    router.push('/wishlist' as any);
  };

  const handleLocationPress = () => {
    router.push('/lokasi' as any);
  };

  const handleNotificationsPress = () => {
    router.push('/notifikasi' as any);
  };

  // ── Handler Tab Navigasi ───────────────────────────────────────────────────
  const handleTabPress = (tab: TabKey) => {
    setCurrentTab(tab);
    if (tab === 'beranda') {
      router.replace('/(tabs)' as any);
    } else if (tab !== 'profil') {
      Alert.alert('Navigasi', `Membuka tab ${tab.toUpperCase()}`);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />

      <View style={[styles.screenContainer, { backgroundColor: colors.background }]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Header Halaman ─────────────────────────────────────────────── */}
          <View style={styles.pageHeaderRow}>
            <View style={styles.pageHeaderTextWrap}>
              <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>
                Profil Saya
              </Text>
              <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>
                Informasi akun KampusMarket
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.headerSettingsButton,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                pressed && styles.buttonPressed,
              ]}
              onPress={handleSettingsPress}
              accessibilityRole="button"
              accessibilityLabel="Pengaturan"
              accessibilityHint="Buka halaman pengaturan tampilan dan status aplikasi"
            >
              <Ionicons
                name="settings-outline"
                size={20}
                color={colors.accent}
                importantForAccessibility="no"
              />
            </Pressable>
          </View>

          {/* ── Kartu Avatar & Nama ────────────────────────────────────────── */}
          <View
            style={[
              styles.profileCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
            accessibilityRole="summary"
            accessibilityLabel={`Profil: ${displayName}, ${user?.email ?? ''}`}
          >
            {/* Avatar Inisial */}
            <View
              style={[
                styles.avatarCircle,
                {
                  backgroundColor: colors.accentSoft,
                  borderColor: colors.accentBorder,
                },
              ]}
              importantForAccessibility="no"
            >
              <Text
                style={[styles.avatarText, { color: colors.accentText }]}
                importantForAccessibility="no"
              >
                {initials || 'M'}
              </Text>
            </View>

            {/* Nama & Email */}
            <Text style={[styles.userName, { color: colors.textPrimary }]}>
              {displayName}
            </Text>
            <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
              {user?.email ?? 'email@kampus.ac.id'}
            </Text>

            {/* Badge NIM Terverifikasi */}
            <View
              style={[
                styles.nimBadge,
                {
                  backgroundColor: colors.accentSoft,
                  borderColor: colors.accentBorder,
                },
              ]}
              accessibilityRole="text"
              accessibilityLabel={
                user?.nim
                  ? `NIM terverifikasi: ${user.nim}`
                  : 'Mahasiswa Aktif Terverifikasi'
              }
            >
              <Ionicons
                name="shield-checkmark"
                size={14}
                color={colors.accentText}
                importantForAccessibility="no"
              />
              <Text
                style={[styles.nimBadgeText, { color: colors.accentText }]}
                importantForAccessibility="no"
              >
                {user?.nim
                  ? `NIM ${user.nim} · Terverifikasi`
                  : 'Mahasiswa Aktif · Terverifikasi'}
              </Text>
            </View>
          </View>

          {/* ── Ubah Nama Tampilan ─────────────────────────────────────────── */}
          <View
            style={[
              styles.editSection,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              Nama Tampilan
            </Text>
            <View style={styles.editForm}>
              <TextInput
                value={nameInput}
                onChangeText={(text) => {
                  setNameInput(text);
                  if (nameError) setNameError(null);
                  if (nameSavedMessage) setNameSavedMessage(null);
                }}
                placeholder="Masukkan nama tampilan (maks 40 karakter)"
                placeholderTextColor={colors.textMuted}
                maxLength={40}
                returnKeyType="done"
                onSubmitEditing={handleSaveName}
                style={[
                  styles.nameInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: nameError ? colors.danger : colors.inputBorder,
                    color: colors.textPrimary,
                  },
                ]}
                accessibilityLabel="Input nama tampilan"
                accessibilityHint="Ketik nama tampilan baru, maksimal 40 karakter"
              />

              <Pressable
                style={({ pressed }) => [
                  styles.saveNameButton,
                  { backgroundColor: colors.accent },
                  pressed && styles.buttonPressed,
                ]}
                onPress={handleSaveName}
                accessibilityRole="button"
                accessibilityLabel="Simpan nama tampilan"
                accessibilityHint="Menyimpan perubahan nama tampilan ke profil"
              >
                <Text style={styles.saveNameButtonText} importantForAccessibility="no">
                  Simpan
                </Text>
              </Pressable>
            </View>

            {nameError && (
              <Text
                style={[styles.feedbackError, { color: colors.danger }]}
                accessibilityRole="alert"
              >
                {nameError}
              </Text>
            )}
            {nameSavedMessage && !nameError && (
              <Text
                style={[styles.feedbackSuccess, { color: colors.accentText }]}
                accessibilityRole="text"
              >
                {nameSavedMessage}
              </Text>
            )}
          </View>

          {/* ── Informasi Akun (Detail Row) ────────────────────────────────── */}
          <View
            style={[
              styles.infoSection,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              Informasi Akun
            </Text>

            {/* Baris Nama */}
            <View
              style={[styles.infoRow, { borderTopColor: colors.border }]}
              accessibilityRole="text"
              accessibilityLabel={`Nama tampilan: ${displayName}`}
            >
              <View
                style={[styles.infoIconWrapper, { backgroundColor: colors.accentSoft }]}
                importantForAccessibility="no"
              >
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={colors.accentText}
                  importantForAccessibility="no"
                />
              </View>
              <View style={styles.infoContent}>
                <Text
                  style={[styles.infoLabel, { color: colors.textMuted }]}
                  importantForAccessibility="no"
                >
                  Nama Tampilan
                </Text>
                <Text
                  style={[styles.infoValue, { color: colors.textPrimary }]}
                  importantForAccessibility="no"
                >
                  {displayName}
                </Text>
              </View>
            </View>

            {/* Baris Email */}
            <View
              style={[styles.infoRow, { borderTopColor: colors.border }]}
              accessibilityRole="text"
              accessibilityLabel={`Email: ${user?.email ?? '-'}`}
            >
              <View
                style={[styles.infoIconWrapper, { backgroundColor: colors.accentSoft }]}
                importantForAccessibility="no"
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={colors.accentText}
                  importantForAccessibility="no"
                />
              </View>
              <View style={styles.infoContent}>
                <Text
                  style={[styles.infoLabel, { color: colors.textMuted }]}
                  importantForAccessibility="no"
                >
                  Email
                </Text>
                <Text
                  style={[styles.infoValue, { color: colors.textPrimary }]}
                  importantForAccessibility="no"
                >
                  {user?.email ?? '-'}
                </Text>
              </View>
            </View>

            {/* Baris NIM */}
            <View
              style={[
                styles.infoRow,
                styles.infoRowLast,
                { borderTopColor: colors.border },
              ]}
              accessibilityRole="text"
              accessibilityLabel={`NIM: ${user?.nim ?? '-'}`}
            >
              <View
                style={[styles.infoIconWrapper, { backgroundColor: colors.accentSoft }]}
                importantForAccessibility="no"
              >
                <Ionicons
                  name="card-outline"
                  size={18}
                  color={colors.accentText}
                  importantForAccessibility="no"
                />
              </View>
              <View style={styles.infoContent}>
                <Text
                  style={[styles.infoLabel, { color: colors.textMuted }]}
                  importantForAccessibility="no"
                >
                  NIM
                </Text>
                <Text
                  style={[styles.infoValue, { color: colors.textPrimary }]}
                  importantForAccessibility="no"
                >
                  {user?.nim ?? '-'}
                </Text>
              </View>
            </View>
          </View>

          {/* ── Seksi Fitur ─────────────────────────────────────────────────── */}
          <View
            style={[
              styles.featureSection,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              Fitur
            </Text>

            {/* Tombol Pengaturan */}
            <Pressable
              style={({ pressed }) => [
                styles.featureRow,
                { borderTopColor: colors.border },
                pressed && { backgroundColor: colors.surfaceMuted },
              ]}
              onPress={handleSettingsPress}
              accessibilityRole="button"
              accessibilityLabel="Pengaturan, buka halaman tema dan status aplikasi"
              accessibilityHint="Navigasi ke halaman pengaturan untuk mengubah tema dan melihat status aplikasi"
            >
              <View
                style={[styles.featureIconWrapper, { backgroundColor: colors.accentSoft }]}
                importantForAccessibility="no"
              >
                <Ionicons
                  name="settings-outline"
                  size={18}
                  color={colors.accentText}
                  importantForAccessibility="no"
                />
              </View>
              <View style={styles.featureContent}>
                <Text
                  style={[styles.featureLabel, { color: colors.textPrimary }]}
                  importantForAccessibility="no"
                >
                  Pengaturan
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.textMuted }]}
                  importantForAccessibility="no"
                >
                  Tema Terang/Gelap dan status aplikasi
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
                importantForAccessibility="no"
              />
            </Pressable>

            {/* Tombol Sensor Gerak */}
            <Pressable
              style={({ pressed }) => [
                styles.featureRow,
                { borderTopColor: colors.border },
                pressed && { backgroundColor: colors.surfaceMuted },
              ]}
              onPress={handleSensorPress}
              accessibilityRole="button"
              accessibilityLabel="Sensor Gerak, buka halaman pembaca accelerometer"
              accessibilityHint="Navigasi ke halaman yang menampilkan data accelerometer perangkat secara real-time"
            >
              <View
                style={[styles.featureIconWrapper, { backgroundColor: colors.accentSoft }]}
                importantForAccessibility="no"
              >
                <Ionicons
                  name="phone-portrait-outline"
                  size={18}
                  color={colors.accentText}
                  importantForAccessibility="no"
                />
              </View>
              <View style={styles.featureContent}>
                <Text
                  style={[styles.featureLabel, { color: colors.textPrimary }]}
                  importantForAccessibility="no"
                >
                  Sensor Gerak
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.textMuted }]}
                  importantForAccessibility="no"
                >
                  Baca data accelerometer perangkat
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
                importantForAccessibility="no"
              />
            </Pressable>

            {/* Tombol Wishlist Saya */}
            <Pressable
              style={({ pressed }) => [
                styles.featureRow,
                { borderTopColor: colors.border },
                pressed && { backgroundColor: colors.surfaceMuted },
              ]}
              onPress={handleWishlistPress}
              accessibilityRole="button"
              accessibilityLabel="Wishlist Saya, buka daftar barang yang ingin dibeli"
              accessibilityHint="Navigasi ke halaman wishlist untuk melihat dan mengelola daftar belanja"
            >
              <View
                style={[styles.featureIconWrapper, { backgroundColor: colors.accentSoft }]}
                importantForAccessibility="no"
              >
                <Ionicons
                  name="heart-outline"
                  size={18}
                  color={colors.accentText}
                  importantForAccessibility="no"
                />
              </View>
              <View style={styles.featureContent}>
                <Text
                  style={[styles.featureLabel, { color: colors.textPrimary }]}
                  importantForAccessibility="no"
                >
                  Wishlist Saya
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.textMuted }]}
                  importantForAccessibility="no"
                >
                  Barang yang ingin kamu cari atau beli
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
                importantForAccessibility="no"
              />
            </Pressable>

            {/* Tombol Lokasi Saya */}
            <Pressable
              style={({ pressed }) => [
                styles.featureRow,
                { borderTopColor: colors.border },
                pressed && { backgroundColor: colors.surfaceMuted },
              ]}
              onPress={handleLocationPress}
              accessibilityRole="button"
              accessibilityLabel="Lokasi Saya, buka halaman pengambilan lokasi GPS"
              accessibilityHint="Navigasi ke halaman untuk melihat posisi dan koordinat area kampus"
            >
              <View
                style={[styles.featureIconWrapper, { backgroundColor: colors.accentSoft }]}
                importantForAccessibility="no"
              >
                <Ionicons
                  name="location-outline"
                  size={18}
                  color={colors.accentText}
                  importantForAccessibility="no"
                />
              </View>
              <View style={styles.featureContent}>
                <Text
                  style={[styles.featureLabel, { color: colors.textPrimary }]}
                  importantForAccessibility="no"
                >
                  Lokasi Saya
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.textMuted }]}
                  importantForAccessibility="no"
                >
                  Cek koordinat GPS dan area kampus
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
                importantForAccessibility="no"
              />
            </Pressable>

            {/* Tombol Notifikasi */}
            <Pressable
              style={({ pressed }) => [
                styles.featureRow,
                { borderTopColor: colors.border },
                pressed && { backgroundColor: colors.surfaceMuted },
              ]}
              onPress={handleNotificationsPress}
              accessibilityRole="button"
              accessibilityLabel="Notifikasi, buka halaman pendaftaran push notification"
              accessibilityHint="Navigasi ke halaman untuk mendaftarkan perangkat dan melihat status notifikasi"
            >
              <View
                style={[styles.featureIconWrapper, { backgroundColor: colors.accentSoft }]}
                importantForAccessibility="no"
              >
                <Ionicons
                  name="notifications-outline"
                  size={18}
                  color={colors.accentText}
                  importantForAccessibility="no"
                />
              </View>
              <View style={styles.featureContent}>
                <Text
                  style={[styles.featureLabel, { color: colors.textPrimary }]}
                  importantForAccessibility="no"
                >
                  Notifikasi
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.textMuted }]}
                  importantForAccessibility="no"
                >
                  Atur dan daftarkan push notification perangkat
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
                importantForAccessibility="no"
              />
            </Pressable>
          </View>

          {/* ── Tombol Logout ──────────────────────────────────────────────── */}
          <Pressable
            style={({ pressed }) => [
              styles.logoutButton,
              {
                backgroundColor: colors.dangerBg,
                borderColor: colors.dangerBorder,
              },
              pressed && styles.buttonPressed,
              isLoggingOut && styles.buttonDisabled,
            ]}
            onPress={handleLogout}
            disabled={isLoggingOut}
            accessibilityRole="button"
            accessibilityLabel="Keluar dari KampusMarket"
            accessibilityHint="Ketuk untuk keluar dari akun dan kembali ke halaman login"
            accessibilityState={{ disabled: isLoggingOut, busy: isLoggingOut }}
          >
            {isLoggingOut ? (
              <ActivityIndicator color={colors.danger} size="small" />
            ) : (
              <>
                <Ionicons
                  name="log-out-outline"
                  size={20}
                  color={colors.danger}
                  importantForAccessibility="no"
                />
                <Text
                  style={[styles.logoutButtonText, { color: colors.danger }]}
                  importantForAccessibility="no"
                >
                  Keluar dari Akun
                </Text>
              </>
            )}
          </Pressable>

          {/* Catatan Keamanan */}
          <Text style={[styles.securityNote, { color: colors.textMuted }]}>
            Sesi kamu aman dan terenkripsi. Token tidak pernah disimpan di tempat yang tidak aman.
          </Text>
        </ScrollView>

        {/* Bottom Navigation */}
        <BottomNav activeTab={currentTab} onTabPress={handleTabPress} />
      </View>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },

  // Header Halaman
  pageHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  pageHeaderTextWrap: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  headerSettingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Kartu Profil
  profileCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 3,
  },
  avatarText: {
    fontSize: 30,
    fontWeight: '800',
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center',
  },
  userEmail: {
    fontSize: 14,
    marginBottom: 14,
    textAlign: 'center',
  },
  nimBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  nimBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // Seksi Ubah Nama Tampilan
  editSection: {
    borderRadius: 16,
    marginBottom: 20,
    paddingBottom: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  editForm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  nameInput: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '500',
  },
  saveNameButton: {
    minWidth: 76,
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveNameButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  feedbackError: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 16,
    marginTop: 8,
  },
  feedbackSuccess: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 16,
    marginTop: 8,
  },

  // Seksi Informasi Akun
  infoSection: {
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    minHeight: 56,
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '600',
  },

  // Seksi Fitur
  featureSection: {
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    minHeight: 56,
  },
  featureIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  featureContent: {
    flex: 1,
  },
  featureLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 12,
  },

  // Tombol Logout
  logoutButton: {
    minHeight: 52,
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    marginBottom: 16,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  buttonDisabled: {
    opacity: 0.6,
  },

  // Catatan Keamanan
  securityNote: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: 8,
  },
});
