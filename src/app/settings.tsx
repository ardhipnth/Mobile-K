/**
 * settings.tsx — Halaman Pengaturan KampusMarket
 *
 * Rute: /settings (di luar grup (tabs) dan (auth))
 *
 * Menampilkan:
 *  - Header dengan tombol Kembali
 *  - Nama tampilan dari global state (UserProfileContext)
 *  - Toggle tema Terang / Gelap yang mengubah `themeMode`
 *  - Panel "Status Aplikasi" (AppState saat ini, jumlah pindah ke background,
 *    dan waktu terakhir kembali ke active) sebagai bukti lifecycle saat demo.
 *
 * Aksesibilitas: accessibilityLabel, accessibilityRole, tap target minimal 44x44.
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserProfile } from '@/context/UserProfileContext';
import { useAppTheme } from '@/utils/appTheme';

export default function SettingsScreen() {
  const router = useRouter();
  const {
    displayName,
    themeMode,
    setThemeMode,
    appState,
    backgroundCount,
    lastActiveAt,
  } = useUserProfile();
  const { colors, isDark } = useAppTheme();

  const handleToggleTheme = () => {
    setThemeMode(isDark ? 'terang' : 'gelap');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />

      <View style={[styles.screenContainer, { backgroundColor: colors.background }]}>
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
            },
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
              color={colors.accent}
              importantForAccessibility="no"
            />
            <Text
              style={[styles.backButtonText, { color: colors.accent }]}
              importantForAccessibility="no"
            >
              Kembali
            </Text>
          </Pressable>

          <Text
            style={[styles.headerTitle, { color: colors.textPrimary }]}
            accessibilityRole="header"
          >
            Pengaturan
          </Text>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* ── Kartu Profil Aktif ───────────────────────────────────────── */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            accessibilityRole="summary"
            accessibilityLabel={`Nama tampilan aktif: ${displayName}`}
          >
            <View style={styles.cardHeaderRow} importantForAccessibility="no">
              <Ionicons name="person-circle-outline" size={20} color={colors.accent} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Profil Aktif
              </Text>
            </View>
            <View
              style={[styles.infoRow, { borderTopColor: colors.border }]}
              importantForAccessibility="no"
            >
              <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
                Nama Tampilan
              </Text>
              <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
                {displayName}
              </Text>
            </View>
          </View>

          {/* ── Kartu Tema Tampilan ──────────────────────────────────────── */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.cardHeaderRow} importantForAccessibility="no">
              <Ionicons name="color-palette-outline" size={20} color={colors.accent} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Tema Tampilan
              </Text>
            </View>

            <View
              style={[styles.switchRow, { borderTopColor: colors.border }]}
            >
              <View style={styles.switchTextWrap} importantForAccessibility="no">
                <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
                  Mode Gelap
                </Text>
                <Text style={[styles.switchSubtitle, { color: colors.textMuted }]}>
                  Tema aktif: {themeMode === 'gelap' ? 'Gelap' : 'Terang'}
                </Text>
              </View>

              <Switch
                value={isDark}
                onValueChange={(value) => setThemeMode(value ? 'gelap' : 'terang')}
                trackColor={{ false: '#CBD5E1', true: '#2563EB' }}
                thumbColor="#FFFFFF"
                accessibilityRole="switch"
                accessibilityLabel="Toggle tema Terang atau Gelap"
                accessibilityHint="Mengubah tema antara mode terang dan mode gelap"
                accessibilityState={{ checked: isDark }}
              />
            </View>

            <View style={styles.modeButtonsRow}>
              <Pressable
                style={({ pressed }) => [
                  styles.modeButton,
                  {
                    backgroundColor: !isDark ? colors.accent : colors.surfaceMuted,
                    borderColor: !isDark ? colors.accent : colors.border,
                  },
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => setThemeMode('terang')}
                accessibilityRole="button"
                accessibilityLabel="Pilih tema Terang"
                accessibilityState={{ selected: !isDark }}
              >
                <Ionicons
                  name="sunny-outline"
                  size={16}
                  color={!isDark ? '#FFFFFF' : colors.textSecondary}
                  importantForAccessibility="no"
                />
                <Text
                  style={[
                    styles.modeButtonText,
                    { color: !isDark ? '#FFFFFF' : colors.textSecondary },
                  ]}
                  importantForAccessibility="no"
                >
                  Terang
                </Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.modeButton,
                  {
                    backgroundColor: isDark ? colors.accent : colors.surfaceMuted,
                    borderColor: isDark ? colors.accent : colors.border,
                  },
                  pressed && styles.buttonPressed,
                ]}
                onPress={handleToggleTheme}
                accessibilityRole="button"
                accessibilityLabel="Pilih tema Gelap"
                accessibilityState={{ selected: isDark }}
              >
                <Ionicons
                  name="moon-outline"
                  size={16}
                  color={isDark ? '#FFFFFF' : colors.textSecondary}
                  importantForAccessibility="no"
                />
                <Text
                  style={[
                    styles.modeButtonText,
                    { color: isDark ? '#FFFFFF' : colors.textSecondary },
                  ]}
                  importantForAccessibility="no"
                >
                  Gelap
                </Text>
              </Pressable>
            </View>
          </View>

          {/* ── Panel "Status Aplikasi" (Bukti AppState Lifecycle) ───────── */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            accessibilityRole="summary"
            accessibilityLabel={`Status Aplikasi: state saat ini ${appState}, perpindahan ke background ${backgroundCount} kali, terakhir kembali active ${lastActiveAt ?? 'belum pernah'}`}
          >
            <View style={styles.cardHeaderRow} importantForAccessibility="no">
              <Ionicons name="pulse-outline" size={20} color={colors.accent} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Status Aplikasi
              </Text>
            </View>

            <View
              style={[styles.infoRow, { borderTopColor: colors.border }]}
              importantForAccessibility="no"
            >
              <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
                AppState Saat Ini
              </Text>
              <View
                style={[
                  styles.stateBadge,
                  {
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.accentBorder,
                  },
                ]}
              >
                <Text style={[styles.stateBadgeText, { color: colors.accentText }]}>
                  {appState}
                </Text>
              </View>
            </View>

            <View
              style={[styles.infoRow, { borderTopColor: colors.border }]}
              importantForAccessibility="no"
            >
              <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
                Pindah ke Background
              </Text>
              <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
                {backgroundCount} kali
              </Text>
            </View>

            <View
              style={[
                styles.infoRow,
                styles.infoRowLast,
                { borderTopColor: colors.border },
              ]}
              importantForAccessibility="no"
            >
              <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
                Terakhir Kembali Active
              </Text>
              <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
                {lastActiveAt ?? 'Belum pernah'}
              </Text>
            </View>
          </View>
        </ScrollView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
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
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  headerSpacer: {
    minWidth: 84,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
    gap: 16,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  card: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  infoRowLast: {
    paddingBottom: 2,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    minHeight: 52,
  },
  switchTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  switchTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  switchSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  modeButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modeButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  modeButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  stateBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  stateBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
