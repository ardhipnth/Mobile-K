/**
 * Root Layout — KampusMarket
 *
 * Membungkus seluruh app dengan AuthProvider agar state autentikasi
 * tersedia di semua layar. Redireksi otomatis:
 *  - Jika belum login → arahkan ke /(auth)/login
 *  - Jika sudah login  → arahkan ke /(tabs)
 *
 * Selama sesi sedang dimuat dari SecureStore, tampilkan layar
 * loading sederhana agar tidak ada flash ke halaman yang salah.
 */

import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type ErrorBoundaryProps, Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import {
  UserProfileProvider,
  useUserProfile,
} from '@/context/UserProfileContext';
import { useAppTheme } from '@/utils/appTheme';
import { useNotificationNavigation } from '@/hooks/useNotificationNavigation';

// ─── Guard: Redirect berdasarkan status autentikasi ───────────────────────────

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { isHydrated } = useUserProfile();
  const { colors } = useAppTheme();
  const router = useRouter();
  const segments = useSegments();
  useEffect(() => {
    // Tunggu sampai sesi selesai dimuat
    if (isLoading) return;

    const inAuthGroup = (segments[0] as string) === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      // Belum login, arahkan ke Login
      router.replace('/(auth)/login' as any);
    } else if (isAuthenticated && inAuthGroup) {
      // Sudah login tapi masih di halaman auth, arahkan ke Home
      router.replace('/(tabs)' as any);
    }
  }, [isAuthenticated, isLoading, router, segments]);

  // Tampilan loading saat sesi atau profil sedang dimuat agar tidak ada kedipan nilai lama
  if (isLoading || (isAuthenticated && !isHydrated)) {
    return (
      <View
        style={[loadingStyles.container, { backgroundColor: colors.background }]}
        accessibilityLabel="Memuat aplikasi"
        accessibilityRole="progressbar"
      >
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return <>{children}</>;
}

const loadingStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
});

// ─── Root Stack dengan background sesuai tema ─────────────────────────────────

function ThemedStack() {
  const { colors } = useAppTheme();
  useNotificationNavigation();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}

// ─── Error Boundary Bawaan Expo Router ────────────────────────────────────────

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={fallbackStyles.container}>
        <Ionicons
          name="alert-circle-outline"
          size={48}
          color="#DC2626"
          importantForAccessibility="no"
        />
        <Text style={fallbackStyles.title} accessibilityRole="header">
          Terjadi kesalahan. Coba lagi
        </Text>
        <Pressable
          style={({ pressed }) => [
            fallbackStyles.button,
            pressed && fallbackStyles.buttonPressed,
          ]}
          onPress={() => {
            void retry();
          }}
          accessibilityRole="button"
          accessibilityLabel="Coba Lagi"
          accessibilityHint="Memuat ulang tampilan aplikasi"
        >
          <Text style={fallbackStyles.buttonText} importantForAccessibility="no">
            Coba Lagi
          </Text>
        </Pressable>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const fallbackStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 24,
    gap: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  button: {
    minHeight: 44,
    minWidth: 120,
    backgroundColor: '#1D4ED8',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

// ─── Root Layout ──────────────────────────────────────────────────────────────

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <UserProfileProvider>
          <AuthGuard>
            <ThemedStack />
          </AuthGuard>
        </UserProfileProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
