import { BottomNav, TabKey } from '@/components/BottomNav';
import { ProductCard, ProductItem } from '@/components/ProductCard';
import { StateView } from '@/components/StateView';
import { useAuth } from '@/context/AuthContext';
import { useUserProfile } from '@/context/UserProfileContext';
import { getProducts } from '@/services/productService';
import {
  addToWishlist,
  fetchWishlistProductIds,
  removeFromWishlist,
} from '@/services/wishlistService';
import { Product } from '@/types/product';
import { useAppTheme } from '@/utils/appTheme';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export type RequestStatus = 'loading' | 'success' | 'error' | 'empty';

// Dibuat sekali di level modul supaya identitas fungsinya tidak berubah antar render.
const keyById = (item: { id: string }) => item.id;

export default function HomeScreen() {
  const { logout, user } = useAuth();
  const { displayName } = useUserProfile();
  const { colors } = useAppTheme();
  const router = useRouter();
  const [currentTab, setCurrentTab] = useState<TabKey>('beranda');

  // ── State data produk dari API & status request ─────────────────────────────
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<RequestStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // ── State wishlist (Set product_id untuk status ikon hati) ──────────────────
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(new Set());
  // Salinan terbaru wishlistedIds, supaya handler tidak berganti identitas tiap wishlist berubah.
  const wishlistedIdsRef = useRef(wishlistedIds);
  useEffect(() => {
    wishlistedIdsRef.current = wishlistedIds;
  }, [wishlistedIds]);

  const pendingWishlistRef = useRef<Set<string>>(new Set());

  // Dimensi jendela untuk tata letak responsif tanpa hardcode lebar piksel
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  // Menentukan jumlah kolom secara responsif:
  // - HP mode portrait (< 600px): 2 kolom
  // - Layar sedang (HP mode landscape & tablet portrait, 600px - 899px): 3 kolom
  // - Layar lebar (tablet landscape & desktop, >= 900px): 4 kolom
  const numColumns = useMemo(() => {
    if (width >= 900) return 4;
    if (width >= 600) return 3;
    return 2;
  }, [width]);

  // Padding horizontal responsif agar proporsional di HP maupun layar lebar/tablet
  const horizontalPadding = useMemo(() => {
    if (width >= 900) return 32;
    if (width >= 600) return 24;
    return 16;
  }, [width]);

  // Tinggi banner responsif: lebih ramping di mode landscape HP agar tidak menutupi layar
  const bannerHeight = useMemo(() => {
    if (isLandscape && height < 500) return 120;
    if (width >= 900) return 180;
    return 160;
  }, [isLandscape, height, width]);

  // ── Fetch produk dari API dengan penanganan semua kondisi request ───────────
  const fetchProducts = useCallback(async () => {
    setStatus('loading');
    setErrorMessage('');
    try {
      const data = await getProducts();
      setProducts(data);
      if (!data || data.length === 0) {
        setStatus('empty');
      } else {
        setStatus('success');
      }
    } catch (err) {
      setStatus('error');
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Terjadi kesalahan yang tidak diketahui.');
      }
    } finally {
      // Memastikan loading selalu berhenti walau terjadi error tak terduga
      setStatus((prev) => (prev === 'loading' ? 'error' : prev));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchProducts();
    }, [fetchProducts]),
  );

  // Muat ulang wishlist setiap kali layar beranda kembali aktif.
  useFocusEffect(
    useCallback(() => {
    const controller = new AbortController();

    async function loadWishlistIds() {
      try {
        const ids = await fetchWishlistProductIds(controller.signal);
        setWishlistedIds(ids);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        // Error wishlist awal tidak menghalangi tampilan produk beranda
        const msg =
          err instanceof Error ? err.message : 'Gagal memuat status wishlist.';
        Alert.alert('Info Wishlist', msg);
      }
    }

    loadWishlistIds();

    return () => {
      controller.abort();
    };
    }, []),
  );

  // ── Handler toggle wishlist (optimistic update + rollback + abaikan 409) ───
  const handleToggleWishlist = useCallback(
    async (productId: string) => {
      if (pendingWishlistRef.current.has(productId)) return;
      pendingWishlistRef.current.add(productId);

      const wasWishlisted = wishlistedIdsRef.current.has(productId);

      // Optimistic update: ikon langsung berubah saat ditekan
      setWishlistedIds((prev) => {
        const next = new Set(prev);
        if (wasWishlisted) {
          next.delete(productId);
        } else {
          next.add(productId);
        }
        return next;
      });

      try {
        if (wasWishlisted) {
          await removeFromWishlist(productId);
        } else {
          await addToWishlist(productId);
        }
      } catch (err) {
        // Rollback ke status sebelum ditekan bila request gagal
        setWishlistedIds((prev) => {
          const rollback = new Set(prev);
          if (wasWishlisted) {
            rollback.add(productId);
          } else {
            rollback.delete(productId);
          }
          return rollback;
        });

        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui wishlist. Silakan coba lagi.';
        Alert.alert('Wishlist Gagal', msg);
      } finally {
        pendingWishlistRef.current.delete(productId);
      }
    },
    []
  );

  // ── Handler interaksi ──────────────────────────────────────────────────────
  const handleSellPress = () => {
    setCurrentTab('beranda');
    router.push('/jual' as any);
  };

  const handleLogout = () => {
    const logoutAndReturn = async () => {
      try {
        await logout();
        router.replace('/(auth)/login' as any);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Silakan coba lagi.';
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          window.alert(`Gagal keluar: ${message}`);
        } else {
          Alert.alert('Gagal keluar', message);
        }
      }
    };

    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        window.confirm('Apakah kamu yakin ingin keluar dari KampusMarket?')
      ) {
        void logoutAndReturn();
      }
      return;
    }

    Alert.alert(
      'Keluar Akun',
      'Apakah kamu yakin ingin keluar dari KampusMarket?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: () => void logoutAndReturn(),
        },
      ]
    );
  };

  const handleProductPress = useCallback((product: ProductItem) => {
    router.push(`/barang/${encodeURIComponent(product.id)}` as any);
  }, [router]);

  // Placeholder transparan agar kartu barang pada baris terakhir tidak melar (flex: 1)
  // dan lebarnya tetap konsisten dengan kolom di atasnya
  const paddedProducts = useMemo(() => {
    if (products.length === 0) return [];
    const remainder = products.length % numColumns;
    if (remainder === 0) return products;
    const dummyCount = numColumns - remainder;
    const dummies: ProductItem[] = Array.from({ length: dummyCount }, (_, i) => ({
      id: `__dummy_${i}`,
      title: '',
      price: 0,
      faculty: '',
      condition: '',
      location: '',
      sellerName: '',
      imageUrl: '',
    }));
    return [...products, ...dummies];
  }, [products, numColumns]);

  // Komponen Header dan Bagian Atas FlatList
  const renderListHeader = () => (
    <View style={[styles.headerContentWrapper, { paddingHorizontal: horizontalPadding }]}>
      {/* 1. Header: Nama App + Ikon Cari */}
      <View style={styles.appHeader}>
        <View style={styles.brandContainer}>
          <View style={[styles.brandIconWrapper, { backgroundColor: colors.accentSoft }]}>
            <Ionicons name="school" size={22} color={colors.accentText} />
          </View>
          <View>
            <Text style={[styles.appName, { color: colors.accentText }]}>KampusMarket</Text>
            <Text style={[styles.appTagline, { color: colors.textSecondary }]}>Pasar Mahasiswa Satu Kampus</Text>
          </View>
        </View>

        {/* Notifikasi + Logout */}
        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.buttonPressed,
            ]}
            onPress={() => router.push('/notifikasi' as any)}
            accessibilityRole="button"
            accessibilityLabel="Atur notifikasi balasan chat"
            accessibilityHint="Membuka pengaturan notifikasi push untuk pesan baru"
          >
            <Ionicons name="notifications-outline" size={22} color={colors.textPrimary} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.buttonPressed,
            ]}
            onPress={handleLogout}
            accessibilityRole="button"
            accessibilityLabel="Keluar dari akun"
            accessibilityHint="Ketuk untuk keluar dari sesi KampusMarket dan kembali ke halaman login"
          >
            <Ionicons name="log-out-outline" size={22} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      {/* 2. Judul Sambutan & 3. Teks Informasi Singkat */}
      <View style={styles.welcomeSection}>
        <Text style={[styles.welcomeTitle, { color: colors.textPrimary }]}>
          Halo, {displayName}! 👋
        </Text>
        <Text style={[styles.infoText, { color: colors.textSecondary }]}>
          Temukan dan jual barang bekas kebutuhan kuliah secara aman antar teman satu almamater.
        </Text>

        {/* NIM Verified Badge Info */}
        <View
          style={[
            styles.nimNoticeBadge,
            { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder },
          ]}
          accessibilityRole="text"
          accessibilityLabel={
            user?.isNIMVerified
              ? 'Khusus mahasiswa dengan NIM terverifikasi'
              : 'Akun Supabase; NIM belum diverifikasi kampus'
          }
        >
          <Ionicons
            name="shield-checkmark"
            size={16}
            color={colors.accentText}
            importantForAccessibility="no"
          />
          <Text
            style={[styles.nimNoticeText, { color: colors.accentText }]}
            importantForAccessibility="no"
          >
            {user?.isNIMVerified
              ? 'Mahasiswa dengan NIM terverifikasi'
              : 'Akun Supabase · NIM belum diverifikasi'}
          </Text>
        </View>
      </View>

      {/* 4. Banner Gambar (Tinggi responsif di portrait/landscape) */}
      <View
        style={[styles.bannerContainer, { height: bannerHeight }]}
        accessibilityLabel="Bursa Buku dan Alat Praktikum Semester Baru"
      >
        <View style={styles.bannerArtwork} importantForAccessibility="no">
          <Ionicons name="school-outline" size={108} color="rgba(255,255,255,0.16)" />
          <Ionicons name="book-outline" size={64} color="rgba(255,255,255,0.24)" />
        </View>
        {/* Overlay Banner */}
        <View style={styles.bannerOverlay}>
          <View style={styles.bannerPill}>
            <Text style={styles.bannerPillText}>HEMAT AWAL SEMESTER</Text>
          </View>
          <Text style={styles.bannerHeading}>Bursa Buku & Alat Praktikum</Text>
          <Text style={styles.bannerSubtitle}>
            Hemat hingga 70% dari harga baru. COD langsung di koridor kampus!
          </Text>
        </View>
      </View>

      {/* 5. Tombol "Jual Barang" (CTA Utama) */}
      <Pressable
        style={({ pressed }) => [
          styles.ctaButton,
          { backgroundColor: colors.accent, shadowColor: colors.accent },
          width >= 900 && styles.ctaButtonWide,
          pressed && styles.buttonPressed,
        ]}
        onPress={handleSellPress}
        accessibilityRole="button"
        accessibilityLabel="Jual Barang Sekarang"
        accessibilityHint="Navigasi ke formulir untuk mengunggah iklan barang bekas Anda"
      >
        <Ionicons name="add-circle" size={24} color="#FFFFFF" importantForAccessibility="no" />
        <Text style={styles.ctaButtonText} importantForAccessibility="no">Jual Barang Sekarang</Text>
      </Pressable>

      {/* Barang terbaru */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Barang Terbaru di Kampus</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>
              Unggahan paling anyar dari mahasiswa sekitarmu
            </Text>
          </View>
          <View style={[styles.itemCountBadge, { backgroundColor: colors.surfaceMuted }]}>
            <Text style={[styles.itemCountText, { color: colors.textSecondary }]}>
              {products.length} Barang
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />

      {/* Screen Wrapper */}
      <View style={[styles.screenContainer, { backgroundColor: colors.background }]}>
        {/* Tampilkan loading, error, empty, atau success di atas FlatList agar header tetap muncul */}
        {status === 'loading' ? (
          // Saat loading: tampilkan header + spinner StateView
          <FlatList
            key="loading"
            data={[]}
            keyExtractor={() => 'loading'}
            ListHeaderComponent={renderListHeader()}
            ListEmptyComponent={<StateView status="loading" />}
            contentContainerStyle={styles.listContentContainer}
            showsVerticalScrollIndicator={false}
            renderItem={() => null}
          />
        ) : status === 'error' ? (
          // Saat error: tampilkan header + tombol untuk memuat ulang data Supabase.
          <FlatList
            key="error"
            data={[]}
            keyExtractor={() => 'error'}
            ListHeaderComponent={renderListHeader()}
            ListEmptyComponent={
              <StateView
                status="error"
                message={errorMessage}
                onRetry={fetchProducts}
              />
            }
            contentContainerStyle={styles.listContentContainer}
            showsVerticalScrollIndicator={false}
            renderItem={() => null}
          />
        ) : status === 'empty' ? (
          // Saat request berhasil tetapi data barang kosong
          <FlatList
            key="empty"
            data={[]}
            keyExtractor={() => 'empty'}
            ListHeaderComponent={renderListHeader()}
            ListEmptyComponent={<StateView status="empty" />}
            contentContainerStyle={styles.listContentContainer}
            showsVerticalScrollIndicator={false}
            renderItem={() => null}
          />
        ) : (
          // Saat data siap (status === 'success'): tampilkan grid produk
          <FlatList
            key={`products-grid-${numColumns}`}
            data={paddedProducts}
            keyExtractor={keyById}
            numColumns={numColumns}
            columnWrapperStyle={[
              styles.productRow,
              { paddingHorizontal: horizontalPadding },
            ]}
            ListHeaderComponent={renderListHeader()}
            contentContainerStyle={styles.listContentContainer}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              if (item.id.startsWith('__dummy_')) {
                return <View style={styles.dummyCard} />;
              }
              return (
                <ProductCard
                  product={item}
                  onPress={handleProductPress}
                  isWishlisted={wishlistedIds.has(item.id)}
                  onToggleWishlist={handleToggleWishlist}
                />
              );
            }}
            ListEmptyComponent={
              <StateView
                status="empty"
                title="Belum ada barang"
                message="Belum ada barang bekas yang tersedia saat ini."
              />
            }
          />
        )}

        {/* Navigasi bawah: Beranda, Jual, Chat, Profil */}
        <BottomNav
          activeTab={currentTab}
          onTabPress={(tab) => {
            setCurrentTab(tab);
            if (tab === 'profil') router.push('/(tabs)/profile' as any);
            if (tab === 'jual') handleSellPress();
            if (tab === 'chat') router.push('/chat' as any);
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  screenContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  listContentContainer: {
    paddingBottom: 20,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  headerContentWrapper: {
    paddingTop: 8,
  },

  // 1. Header Styles
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brandIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F766E', // Academic Teal
    letterSpacing: -0.3,
  },
  appTagline: {
    fontSize: 11,
    fontWeight: '500',
    color: '#475569',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 44,
    height: 44, // Minimum 44x44 tap target
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },

  // 2 & 3. Welcome & Info
  welcomeSection: {
    marginTop: 6,
    marginBottom: 16,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A', // Kontras tinggi WCAG AAA
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
    marginBottom: 10,
  },
  nimNoticeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 6,
    alignSelf: 'flex-start',
  },
  nimNoticeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0F766E',
  },

  // 4. Banner Gambar
  bannerContainer: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 16,
    backgroundColor: '#0F172A',
  },
  bannerArtwork: {
    position: 'absolute',
    right: 12,
    top: -18,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bannerOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    top: 0,
    padding: 16,
    justifyContent: 'center',
  },
  bannerPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#F59E0B',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginBottom: 6,
  },
  bannerPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#000000',
    letterSpacing: 0.5,
  },
  bannerHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#F1F5F9',
    lineHeight: 16,
  },

  // 5. Tombol "Jual Barang"
  ctaButton: {
    minHeight: 48, // Memenuhi minimum 44px
    minWidth: 44,
    backgroundColor: '#0F766E',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    marginBottom: 24,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  ctaButtonWide: {
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  // Product listing section
  sectionContainer: {
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  itemCountBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  itemCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
  },

  // Product grid
  productRow: {
    gap: 12,
    marginBottom: 14,
  },
  dummyCard: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});

