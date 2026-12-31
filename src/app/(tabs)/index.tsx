import { BottomNav, TabKey } from '@/components/BottomNav';
import { KampusMascot } from '@/components/KampusMascot';
import { ProductCard, ProductItem } from '@/components/ProductCard';
import { StateView } from '@/components/StateView';
import { CAMPUS_NAME, UMM_FILTER_LOCATIONS } from '@/constants/campus';
import {
  BRAND_INFO,
  MARKET_CATEGORIES,
  matchesMarketCategory,
} from '@/constants/theme';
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
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export type RequestStatus = 'loading' | 'success' | 'error' | 'empty';

// Dibuat sekali di level modul supaya identitas fungsinya tidak berubah antar render.
const keyById = (item: { id: string }) => item.id;

// Contoh fallback sesuai gaya desain bila backend belum memiliki data barang
const FALLBACK_DEMO_PRODUCTS: Product[] = [
  {
    id: 'demo-1',
    title: 'Cincin Punk',
    price: 100000,
    faculty: 'Fashion',
    condition: 'Mulus',
    location: 'Gazebo GKB 4',
    imageUrl: '',
    sellerName: 'Mahasiswa UMM',
    isNIMVerified: true,
  },
  {
    id: 'demo-2',
    title: 'Kalasan Enak / Paket Nasi',
    price: 80000,
    faculty: 'Jasa',
    condition: 'Ready',
    location: 'Gazebo GKB 3',
    imageUrl: '',
    sellerName: 'Mahasiswa UMM',
    isNIMVerified: true,
  },
];

export default function HomeScreen() {
  const { displayName } = useUserProfile();
  const { colors, isDark } = useAppTheme();
  const router = useRouter();
  const [currentTab, setCurrentTab] = useState<TabKey>('beranda');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string>('Semua Area UMM');
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [allProductsModalVisible, setAllProductsModalVisible] = useState(false);

  // ── State data produk dari API & status request ─────────────────────────────
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<RequestStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // ── State wishlist (Set product_id untuk status ikon hati) ──────────────────
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(new Set());
  const wishlistedIdsRef = useRef<Set<string>>(wishlistedIds);
  const pendingWishlistRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    wishlistedIdsRef.current = wishlistedIds;
  }, [wishlistedIds]);

  const { width } = useWindowDimensions();

  const numColumns = useMemo(() => {
    if (width >= 900) return 4;
    if (width >= 600) return 3;
    return 2;
  }, [width]);

  const horizontalPadding = useMemo(() => {
    if (width >= 900) return 32;
    if (width >= 600) return 24;
    return 16;
  }, [width]);

  // ── Fetch produk dari API dengan fallback demo bila kosong ──────────────────
  const fetchProducts = useCallback(async () => {
    setStatus('loading');
    setErrorMessage('');
    try {
      const data = await getProducts();
      if (!data || data.length === 0) {
        setProducts(FALLBACK_DEMO_PRODUCTS);
        setStatus('success');
      } else {
        setProducts(data);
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
        }
      }

      void loadWishlistIds();

      return () => {
        controller.abort();
      };
    }, []),
  );

  // ── Handler toggle wishlist (optimistic update + rollback) ─────────────────
  const handleToggleWishlist = useCallback(async (productId: string) => {
    if (productId.startsWith('demo-')) {
      setWishlistedIds((prev) => {
        const next = new Set(prev);
        if (next.has(productId)) next.delete(productId);
        else next.add(productId);
        return next;
      });
      return;
    }

    if (pendingWishlistRef.current.has(productId)) return;
    pendingWishlistRef.current.add(productId);

    const wasWishlisted = wishlistedIdsRef.current.has(productId);

    setWishlistedIds((prev) => {
      const next = new Set(prev);
      if (wasWishlisted) next.delete(productId);
      else next.add(productId);
      return next;
    });

    try {
      if (wasWishlisted) {
        await removeFromWishlist(productId);
      } else {
        await addToWishlist(productId);
      }
    } catch (err) {
      setWishlistedIds((prev) => {
        const rollback = new Set(prev);
        if (wasWishlisted) rollback.add(productId);
        else rollback.delete(productId);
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
  }, []);

  const handleSellPress = () => {
    setCurrentTab('beranda');
    router.push('/jual' as any);
  };

  const handleProductPress = useCallback(
    (product: ProductItem) => {
      if (product.id.startsWith('demo-')) {
        Alert.alert(
          product.title,
          `Contoh barang demo (${product.location}). Tambahkan barang asli lewat tombol Jual (+) untuk membuka halaman detail Supabase.`,
        );
        return;
      }
      router.push(`/barang/${encodeURIComponent(product.id)}` as any);
    },
    [router],
  );

  // Filter produk berdasarkan pencarian, kategori pastel, dan titik area UMM
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const isAllUMM = selectedLocation === 'Semua Area UMM';
    const locKeyword = selectedLocation.toLowerCase();

    return products.filter((item) => {
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.faculty.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      const matchesCat =
        !selectedCategory ||
        matchesMarketCategory(`${item.faculty} ${item.title}`, selectedCategory);
      const matchesLoc =
        isAllUMM || item.location.toLowerCase().includes(locKeyword);

      return matchesQuery && matchesCat && matchesLoc;
    });
  }, [products, searchQuery, selectedCategory, selectedLocation]);

  const paddedProducts = useMemo(() => {
    if (filteredProducts.length === 0) return [];
    const remainder = filteredProducts.length % numColumns;
    if (remainder === 0) return filteredProducts;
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
    return [...filteredProducts, ...dummies];
  }, [filteredProducts, numColumns]);

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    selectedCategory !== null ||
    selectedLocation !== 'Semua Area UMM';

  const headerLocationLabel =
    selectedLocation === 'Semua Area UMM' ? CAMPUS_NAME : selectedLocation;

  const userDisplayName = displayName?.trim() || 'Mahasiswa UMM';

  // Komponen Header dan Bagian Atas FlatList
  const renderListHeader = () => (
    <View style={[styles.headerContentWrapper, { paddingHorizontal: horizontalPadding }]}>
      {/* 1. Top Header Bar */}
      <View style={styles.appHeader}>
        <Pressable
          style={styles.locationHeaderBtn}
          onPress={() => setLocationModalVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={`Area lokasi saat ini ${headerLocationLabel}. Ketuk untuk ganti area Kampus 3 UMM`}
          accessibilityHint="Membuka daftar pilihan lokasi COD di Kampus 3 UMM"
        >
          <Ionicons
            name="location"
            size={18}
            color={colors.accentText}
            importantForAccessibility="no"
          />
          <Text
            style={[styles.locationHeaderTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
            importantForAccessibility="no"
          >
            {headerLocationLabel}
          </Text>
          <Ionicons
            name="chevron-down"
            size={15}
            color={colors.textMuted}
            importantForAccessibility="no"
          />
        </Pressable>

        {/* Kanan: Notifikasi (lonceng) & Akun/Info melingkar */}
        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.buttonPressed,
            ]}
            onPress={() => router.push('/notifikasi' as any)}
            accessibilityRole="button"
            accessibilityLabel="Notifikasi"
            accessibilityHint="Membuka pengaturan dan status notifikasi"
          >
            <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.buttonPressed,
            ]}
            onPress={() => router.push('/(tabs)/profile' as any)}
            accessibilityRole="button"
            accessibilityLabel="Akun dan Profil"
            accessibilityHint="Membuka halaman profil dan pengaturan akun"
          >
            <Ionicons name="person-circle-outline" size={22} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      {/* 2. Bar Pencarian Rounded Penuh & Tombol Filter */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchInputWrapper,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons
            name="search"
            size={18}
            color={colors.textMuted}
            importantForAccessibility="no"
          />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari buku, laptop, perlengkapan kos..."
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            accessibilityLabel="Cari buku, laptop, perlengkapan kos"
            accessibilityRole="search"
          />
          {searchQuery.length > 0 && (
            <Pressable
              onPress={() => setSearchQuery('')}
              style={styles.clearSearchBtn}
              accessibilityRole="button"
              accessibilityLabel="Hapus kata kunci pencarian"
              accessibilityHint="Mengosongkan kolom pencarian"
            >
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.filterButton,
            {
              backgroundColor:
                selectedLocation !== 'Semua Area UMM'
                  ? colors.accentSoft
                  : colors.surface,
              borderColor:
                selectedLocation !== 'Semua Area UMM'
                  ? colors.accent
                  : colors.border,
            },
            pressed && styles.buttonPressed,
          ]}
          onPress={() => setLocationModalVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Filter area Kampus 3 UMM"
          accessibilityHint="Membuka pilihan area COD Kampus 3 UMM"
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={
              selectedLocation !== 'Semua Area UMM'
                ? colors.accentText
                : colors.textPrimary
            }
          />
        </Pressable>
      </View>

      {/* 3. Hero Banner Card + Maskot Ceria */}
      <View
        style={[
          styles.heroBanner,
          {
            backgroundColor: colors.accentSoft,
            borderColor: colors.accentBorder,
          },
        ]}
        accessibilityRole="text"
        accessibilityLabel={`${BRAND_INFO.name} Pasar Khusus Mahasiswa. Halo, ${userDisplayName}. Jual beli aman sesama anak kampus. ${BRAND_INFO.verificationLabel}.`}
      >
        <View style={styles.heroTextCol} importantForAccessibility="no">
          <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
            KampusMarket - Pasar Khusus Mahasiswa
          </Text>
          <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
            Halo, {userDisplayName}! Jual beli aman sesama anak kampus.
          </Text>
          <View
            style={[
              styles.nimNoticeBadge,
              {
                backgroundColor: isDark ? colors.surface : '#FFFFFF',
                borderColor: colors.accentBorder,
              },
            ]}
          >
            <Ionicons
              name="shield-checkmark"
              size={14}
              color={colors.accentText}
              importantForAccessibility="no"
            />
            <Text
              style={[styles.nimNoticeText, { color: colors.accentText }]}
              numberOfLines={1}
            >
              {BRAND_INFO.verificationLabel}
            </Text>
          </View>
        </View>

        <KampusMascot size={76} />
      </View>

      {/* 4. Kategori Horizontal (Squircle Pastel, Label 1 Kata) */}
      <View style={styles.categoriesSection}>
        <FlatList
          horizontal
          data={MARKET_CATEGORIES}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryListContent}
          renderItem={({ item }) => {
            const isSelected = selectedCategory === item.id;
            return (
              <Pressable
                style={styles.categoryItem}
                onPress={() =>
                  setSelectedCategory((prev) => (prev === item.id ? null : item.id))
                }
                accessibilityRole="button"
                accessibilityLabel={`Kategori ${item.label}`}
                accessibilityHint={
                  isSelected
                    ? `Ketuk untuk menghapus filter ${item.label}`
                    : `Ketuk untuk menyaring barang ${item.label}`
                }
                accessibilityState={{ selected: isSelected }}
              >
                <View
                  style={[
                    styles.categorySquircle,
                    {
                      backgroundColor: isSelected
                        ? colors.accent
                        : isDark
                          ? colors.surface
                          : item.pastelBg,
                      borderColor: isSelected ? colors.accent : 'transparent',
                      borderWidth: isSelected ? 2 : 0,
                    },
                  ]}
                  importantForAccessibility="no"
                >
                  <Ionicons
                    name={item.icon}
                    size={22}
                    color={isSelected ? '#FFFFFF' : item.iconColor}
                    importantForAccessibility="no"
                  />
                </View>
                <Text
                  style={[
                    styles.categoryItemLabel,
                    { color: isSelected ? colors.accentText : colors.textPrimary },
                  ]}
                  numberOfLines={1}
                  importantForAccessibility="no"
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>

      {/* 5. Header Seksi: Terbaru di UMM */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Terbaru di UMM
          </Text>
          <Pressable
            onPress={() => {
              if (hasActiveFilter) {
                setSelectedCategory(null);
                setSearchQuery('');
                setSelectedLocation('Semua Area UMM');
              } else {
                setAllProductsModalVisible(true);
              }
            }}
            style={styles.seeAllBtn}
            accessibilityRole="button"
            accessibilityLabel={
              hasActiveFilter ? 'Reset filter dan lihat semua' : 'Lihat Semua barang'
            }
            accessibilityHint={
              hasActiveFilter
                ? 'Menghapus semua filter aktif'
                : 'Membuka daftar seluruh barang yang tersedia di UMM'
            }
          >
            <Text
              style={[styles.seeAllText, { color: colors.accentText }]}
              importantForAccessibility="no"
            >
              {hasActiveFilter ? 'Reset Filter' : 'Lihat Semua'}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={14}
              color={colors.accentText}
              importantForAccessibility="no"
            />
          </Pressable>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <StatusBar barStyle={colors.statusBarStyle} />

      <View style={[styles.screenContainer, { backgroundColor: colors.background }]}>
        {status === 'loading' ? (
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
        ) : (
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
                title="Barang tidak ditemukan"
                message="Coba kata kunci lain atau pilih 'Semua Area UMM'."
              />
            }
          />
        )}

        {/* Bottom Tab Bar 4 Slot */}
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

      {/* Modal Bottom Sheet Pilihan Lokasi Kampus 3 UMM */}
      <Modal
        visible={locationModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLocationModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setLocationModalVisible(false)}
        >
          <Pressable
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => {}}
          >
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Pilih Area Kampus 3 UMM
              </Text>
              <Pressable
                onPress={() => setLocationModalVisible(false)}
                style={styles.modalCloseBtn}
                accessibilityRole="button"
                accessibilityLabel="Tutup pilihan area kampus"
                accessibilityHint="Menutup daftar lokasi"
              >
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {UMM_FILTER_LOCATIONS.map((loc) => {
                const selected = selectedLocation === loc;
                return (
                  <Pressable
                    key={loc}
                    style={({ pressed }) => [
                      styles.modalOption,
                      {
                        borderBottomColor: colors.border,
                        backgroundColor: selected ? colors.accentSoft : 'transparent',
                      },
                      pressed && { opacity: 0.8 },
                    ]}
                    onPress={() => {
                      setSelectedLocation(loc);
                      setLocationModalVisible(false);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={loc}
                    accessibilityHint={`Menyaring barang di area ${loc}`}
                    accessibilityState={{ selected }}
                  >
                    <Ionicons
                      name={selected ? 'radio-button-on' : 'location-outline'}
                      size={18}
                      color={selected ? colors.accentText : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.modalOptionText,
                        {
                          color: selected ? colors.accentText : colors.textPrimary,
                          fontWeight: selected ? '700' : '500',
                        },
                      ]}
                    >
                      {loc}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal Semua Barang di UMM (saat menekan "Lihat Semua >") */}
      <Modal
        visible={allProductsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAllProductsModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setAllProductsModalVisible(false)}
        >
          <Pressable
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                maxHeight: '85%',
              },
            ]}
            onPress={() => {}}
          >
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Semua Barang di UMM ({products.length})
              </Text>
              <Pressable
                onPress={() => setAllProductsModalVisible(false)}
                style={styles.modalCloseBtn}
                accessibilityRole="button"
                accessibilityLabel="Tutup daftar semua barang"
                accessibilityHint="Kembali ke beranda"
              >
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </Pressable>
            </View>

            <FlatList
              data={products}
              keyExtractor={keyById}
              numColumns={2}
              columnWrapperStyle={{ gap: 12, marginBottom: 12 }}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <ProductCard
                  product={item}
                  onPress={(prod) => {
                    setAllProductsModalVisible(false);
                    handleProductPress(prod);
                  }}
                  isWishlisted={wishlistedIds.has(item.id)}
                  onToggleWishlist={handleToggleWishlist}
                />
              )}
              ListEmptyComponent={
                <StateView
                  status="empty"
                  title="Belum ada barang"
                  message="Jadilah mahasiswa pertama yang memasang iklan!"
                />
              }
            />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  screenContainer: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  listContentContainer: {
    paddingBottom: 20,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  headerContentWrapper: {
    paddingTop: 6,
  },

  // 1. Top Header Bar
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: 8,
  },
  locationHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minHeight: 44,
    paddingRight: 8,
  },
  locationHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },

  // 2. Bar Pencarian Rounded Penuh & Filter
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 8,
  },
  clearSearchBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButton: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // 3. Hero Banner Card
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  heroTextCol: {
    flex: 1,
    gap: 6,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
  },
  heroSubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  nimNoticeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 5,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  nimNoticeText: {
    fontSize: 11,
    fontWeight: '600',
  },

  // 4. Kategori Squircle Pastel Horizontal
  categoriesSection: {
    marginBottom: 14,
  },
  categoryListContent: {
    gap: 12,
    paddingRight: 8,
  },
  categoryItem: {
    alignItems: 'center',
    width: 60,
    gap: 6,
  },
  categorySquircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryItemLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },

  // 5. Header Seksi
  sectionContainer: {
    marginBottom: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 44,
    paddingHorizontal: 4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
  },

  // 6. Product grid
  productRow: {
    gap: 12,
    marginBottom: 12,
  },
  dummyCard: {
    flex: 1,
    backgroundColor: 'transparent',
  },

  // Modal Pilihan Lokasi
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '70%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  modalCloseBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderRadius: 10,
    minHeight: 48,
  },
  modalOptionText: {
    fontSize: 14,
    flex: 1,
  },
});
