import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BRAND_INFO } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { startConversation } from '@/services/chatService';
import { deleteProduct, getProductById } from '@/services/productService';
import {
  addToWishlist,
  fetchWishlistProductIds,
  removeFromWishlist,
} from '@/services/wishlistService';
import type { Product } from '@/types/product';
import { ApiError } from '@/utils/apiError';
import { useAppTheme } from '@/utils/appTheme';

const priceFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors, isDark } = useAppTheme();

  const { width } = useWindowDimensions();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [togglingWishlist, setTogglingWishlist] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const controller = new AbortController();
      setError(null);

      getProductById(id)
        .then((result) => {
          if (active && result) setProduct(result);
          else if (active) setError('Barang tidak ditemukan.');
        })
        .catch((reason: unknown) => {
          if (active) {
            setError(
              reason instanceof Error
                ? reason.message
                : 'Gagal memuat detail barang.',
            );
          }
        });

      fetchWishlistProductIds(controller.signal)
        .then((ids) => {
          if (active && id) setIsWishlisted(ids.has(String(id)));
        })
        .catch(() => {
          // Abaikan bila gagal memuat status wishlist awal
        });

      return () => {
        active = false;
        controller.abort();
      };
    }, [id]),
  );

  const removeListing = async () => {
    if (!product) return;
    setDeleting(true);
    try {
      await deleteProduct(product.id);
      router.back();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Gagal menghapus barang.',
      );
      setDeleting(false);
    }
  };

  const confirmRemove = () => {
    if (!product) return;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Hapus "${product.title}"?`)) {
        void removeListing();
      }
      return;
    }

    Alert.alert(
      'Hapus listing?',
      `Barang "${product.title}" akan dihapus dari marketplace.`,
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => void removeListing() },
      ],
    );
  };

  const handleChatWithSeller = async () => {
    if (!product || !user) return;
    setOpeningChat(true);
    setError(null);
    try {
      const conversation = await startConversation(
        { id: user.id, name: user.name },
        product,
      );
      router.push(`/chat/${conversation.id}` as never);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Chat gagal dibuka.',
      );
    } finally {
      setOpeningChat(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!product || togglingWishlist) return;
    const prev = isWishlisted;
    setTogglingWishlist(true);
    setIsWishlisted(!prev);

    try {
      if (prev) {
        await removeFromWishlist(product.id);
      } else {
        await addToWishlist(product.id);
      }
    } catch (err) {
      if (!prev && err instanceof ApiError && err.status === 409) {
        return;
      }
      setIsWishlisted(prev);
      if (!(err instanceof ApiError && err.kind === 'unauthorized')) {
        Alert.alert(
          'Wishlist',
          err instanceof Error ? err.message : 'Gagal memperbarui wishlist.',
        );
      }
    } finally {
      setTogglingWishlist(false);
    }
  };

  const handleShare = async () => {
    if (!product) return;
    try {
      await Share.share({
        message: `${product.title} — ${priceFormatter.format(product.price)} di KampusMarket (COD: ${product.location})`,
      });
    } catch {
      // Abaikan jika pengguna membatalkan share
    }
  };

  const isOwner = !!product && product.sellerId === user?.id;
  const sellerInitials = (product?.sellerName ?? 'M')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <StatusBar barStyle={colors.statusBarStyle} />

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <Pressable
          style={styles.headerButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Kembali ke daftar barang"
          accessibilityHint="Menutup detail barang dan kembali ke beranda"
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Detail Barang
        </Text>

        <View style={styles.headerRightActions}>
          <Pressable
            style={styles.headerButton}
            onPress={() => void handleToggleWishlist()}
            disabled={!product || togglingWishlist}
            accessibilityRole="button"
            accessibilityLabel={isWishlisted ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
            accessibilityHint="Menyimpan atau menghapus barang dari daftar wishlist"
            accessibilityState={{ selected: isWishlisted }}
          >
            <Ionicons
              name={isWishlisted ? 'bookmark' : 'bookmark-outline'}
              size={21}
              color={isWishlisted ? colors.accentText : colors.textPrimary}
            />
          </Pressable>

          <Pressable
            style={styles.headerButton}
            onPress={() => void handleShare()}
            disabled={!product}
            accessibilityRole="button"
            accessibilityLabel="Bagikan barang"
            accessibilityHint="Membagikan informasi barang ini"
          >
            <Ionicons name="share-social-outline" size={21} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      {/* ── Konten Scrollable ───────────────────────────────────────────── */}
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <View
            style={[
              styles.errorBox,
              { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
            ]}
          >
            <Text style={[styles.error, { color: colors.danger }]} accessibilityRole="alert">
              {error}
            </Text>
          </View>
        ) : null}

        {!product && !error ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.accentText} />
            <Text style={{ color: colors.textSecondary, marginTop: 10 }}>
              Memuat detail barang...
            </Text>
          </View>
        ) : null}

        {product ? (
          <>
            {/* Carousel Gambar Swipeable 4:3 + Indikator di kanan atas */}
            <View style={styles.imageWrapper}>
              {product.imageUrl ? (
                <FlatList
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  data={[product.imageUrl]}
                  keyExtractor={(uri, idx) => `${uri}-${idx}`}
                  onMomentumScrollEnd={(e) => {
                    const slideWidth = Math.min(width - 32, 720);
                    const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(slideWidth, 1));
                    setActivePhotoIndex(idx);
                  }}
                  renderItem={({ item: uri }) => (
                    <Image
                      source={{ uri }}
                      style={[
                        styles.image,
                        {
                          width: Math.min(width - 32, 688),
                          backgroundColor: colors.surfaceMuted,
                        },
                      ]}
                      resizeMode="cover"
                      accessibilityLabel={`Foto ${product.title}`}
                    />
                  )}
                />
              ) : (
                <View
                  style={[
                    styles.image,
                    styles.imagePlaceholder,
                    { backgroundColor: colors.surfaceMuted },
                  ]}
                  accessibilityLabel="Foto belum tersedia untuk barang ini"
                  accessibilityRole="image"
                >
                  <Ionicons name="cube-outline" size={56} color={colors.accentText} />
                </View>
              )}
              <View style={styles.photoCounterTopRight}>
                <Text style={styles.photoCounterText}>{activePhotoIndex + 1}/1</Text>
              </View>
            </View>

            {/* Blok Harga & Judul + Pill Kondisi */}
            <View
              style={[
                styles.mainInfoCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.priceRow}>
                <Text style={[styles.price, { color: colors.accentText }]}>
                  {priceFormatter.format(product.price)}
                </Text>
                <View
                  style={[
                    styles.negoPill,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.negoPillText, { color: colors.textPrimary }]}>
                    {product.condition}
                  </Text>
                </View>
              </View>

              <Text
                style={[styles.title, { color: colors.textPrimary }]}
                accessibilityRole="header"
              >
                {product.title}
              </Text>
            </View>

            {/* Kartu Info Penjual dengan divider */}
            <View
              style={[
                styles.sellerCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.sellerAvatar,
                  { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder },
                ]}
              >
                <Text style={[styles.sellerAvatarText, { color: colors.accentText }]}>
                  {sellerInitials || 'M'}
                </Text>
              </View>
              <View style={styles.sellerMeta}>
                <View style={styles.sellerTopRow}>
                  <Text style={[styles.sellerName, { color: colors.textPrimary }]}>
                    {product.sellerName}
                  </Text>
                  <View style={styles.ratingBadge}>
                    <Ionicons name="star" size={14} color={colors.star} />
                    <Text style={[styles.ratingText, { color: colors.textPrimary }]}>4.9</Text>
                  </View>
                </View>

                <View style={styles.sellerVerifiedRow}>
                  <Ionicons
                    name="shield-checkmark"
                    size={13}
                    color={colors.accentText}
                  />
                  <Text
                    style={[styles.sellerVerifiedText, { color: colors.accentText }]}
                    numberOfLines={1}
                  >
                    {BRAND_INFO.verificationLabel}
                  </Text>
                </View>

                <View style={styles.sellerVerifiedRow}>
                  <Ionicons name="location-sharp" size={12} color={colors.textMuted} />
                  <Text style={{ fontSize: 12, color: colors.textMuted }} numberOfLines={1}>
                    {product.location}
                  </Text>
                </View>
              </View>
            </View>

            {/* Detail Spesifikasi (Kondisi, Kategori, Lokasi COD) */}
            <View
              style={[
                styles.detailTableCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.detailTableRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.detailTableLabel, { color: colors.textMuted }]}>Kondisi</Text>
                <Text style={[styles.detailTableValue, { color: colors.textPrimary }]}>
                  {product.condition}
                </Text>
              </View>
              <View style={[styles.detailTableRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.detailTableLabel, { color: colors.textMuted }]}>Kategori</Text>
                <Text style={[styles.detailTableValue, { color: colors.textPrimary }]}>
                  {product.faculty}
                </Text>
              </View>
              <View style={styles.detailTableRow}>
                <Text style={[styles.detailTableLabel, { color: colors.textMuted }]}>Lokasi COD</Text>
                <Text style={[styles.detailTableValue, { color: colors.textPrimary }]}>
                  {product.location}
                </Text>
              </View>
            </View>

            {/* Deskripsi & Kartu Peta Lokasi COD */}
            <View
              style={[
                styles.codCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.codDesc, { color: colors.textSecondary }]}>
                Barang tersedia untuk COD di area Kampus 3 UMM ({product.location}).
                Titik dan waktu pertemuan final bisa disepakati bersama penjual lewat chat.
              </Text>

              <Pressable
                style={({ pressed }) => [
                  styles.mapPreviewCard,
                  {
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.accentBorder,
                  },
                  pressed && { opacity: 0.85 },
                ]}
                onPress={() => router.push('/peta' as any)}
                accessibilityRole="button"
                accessibilityLabel={`Titik COD ${product.location}. Ketuk untuk lihat peta kampus`}
                accessibilityHint="Membuka halaman peta dan geofence kampus"
              >
                <View style={styles.mapPinCircle}>
                  <Ionicons name="location" size={22} color="#FFFFFF" />
                </View>
                <View style={[styles.mapBadge, { backgroundColor: colors.surface }]}>
                  <Text
                    style={[styles.mapBadgeText, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    Titik COD: {product.location}
                  </Text>
                </View>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>

      {/* ── Bottom Action Bar ───────────────────────────────────────────── */}
      {product ? (
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          {isOwner ? (
            <View style={styles.actions}>
              <Pressable
                style={[styles.actionButton, { backgroundColor: colors.accent }]}
                onPress={() =>
                  router.push(`/jual?productId=${encodeURIComponent(product.id)}` as any)
                }
                accessibilityRole="button"
                accessibilityLabel={`Edit ${product.title}`}
                accessibilityHint="Membuka formulir untuk mengubah listing ini"
              >
                <Ionicons name="create-outline" size={18} color="#FFFFFF" />
                <Text style={styles.actionText}>Edit Barang</Text>
              </Pressable>
              <Pressable
                style={[styles.actionButton, styles.deleteButton]}
                onPress={confirmRemove}
                disabled={deleting}
                accessibilityRole="button"
                accessibilityLabel={`Hapus ${product.title}`}
                accessibilityHint="Menghapus listing ini dari Supabase"
                accessibilityState={{ disabled: deleting, busy: deleting }}
              >
                <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
                <Text style={styles.actionText}>Hapus Barang</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.actions}>
              <Pressable
                style={[
                  styles.outlineActionBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  openingChat && styles.disabled,
                ]}
                onPress={() => void handleChatWithSeller()}
                disabled={openingChat}
                accessibilityRole="button"
                accessibilityLabel={`Chat penjual ${product.sellerName}`}
                accessibilityHint="Membuka chat untuk bertanya tentang barang"
              >
                <Ionicons
                  name="chatbubble-outline"
                  size={18}
                  color={colors.textPrimary}
                />
                <Text style={[styles.outlineActionText, { color: colors.textPrimary }]}>
                  Chat Penjual
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.actionButton,
                  { backgroundColor: colors.accent },
                  openingChat && styles.disabled,
                ]}
                onPress={() => void handleChatWithSeller()}
                disabled={openingChat}
                accessibilityRole="button"
                accessibilityLabel={`Ajukan nego atau beli ${product.title}`}
                accessibilityHint="Membuka chat dengan penjual untuk negosiasi dan jadwal COD"
                accessibilityState={{ disabled: openingChat, busy: openingChat }}
              >
                <Text style={styles.actionText}>
                  {openingChat ? 'Membuka chat…' : 'Ajukan Nego / Beli'}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    marginLeft: 4,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: 16,
    gap: 12,
  },
  loadingBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  error: {
    fontWeight: '600',
    fontSize: 13,
  },
  imageWrapper: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    aspectRatio: 4 / 3,
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCounterTopRight: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  photoCounterText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  mainInfoCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  price: {
    fontSize: 22,
    fontWeight: '800',
  },
  negoPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  negoPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 25,
  },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  sellerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerAvatarText: {
    fontSize: 15,
    fontWeight: '800',
  },
  sellerMeta: {
    flex: 1,
    gap: 4,
  },
  sellerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sellerName: {
    fontSize: 15,
    fontWeight: '700',
  },
  sellerVerifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sellerVerifiedText: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailTableCard: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  detailTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 12,
  },
  detailTableLabel: {
    fontSize: 13,
    fontWeight: '500',
    width: 90,
  },
  detailTableValue: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
  },
  codCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  codDesc: {
    fontSize: 13,
    lineHeight: 20,
  },
  mapPreviewCard: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  mapPinCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  mapBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bottomBar: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  outlineActionBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  outlineActionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  actionButton: {
    flex: 1.3,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  deleteButton: {
    backgroundColor: '#B91C1C',
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.65,
  },
});
