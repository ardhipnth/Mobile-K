import { useAppTheme } from '@/utils/appTheme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

export interface ProductItem {
  id: string;
  title: string;
  price: number;
  faculty: string;
  condition: string;
  location: string;
  imageUrl: string;
  sellerName: string;
  isNIMVerified?: boolean;
}

interface ProductCardProps {
  product: ProductItem;
  onPress?: (product: ProductItem) => void;
  style?: StyleProp<ViewStyle>;
  /** Apakah produk ini sudah ada di wishlist pengguna (opsional, default false) */
  isWishlisted?: boolean;
  /**
   * Callback saat ikon hati ditekan.
   * Menerima productId agar pemanggil tidak perlu closure terpisah.
   * Props opsional: bila tidak diberikan, ikon hati tidak ditampilkan.
   */
  onToggleWishlist?: (productId: string) => void;
}

// Dibuat sekali di level modul. Membuat Intl.NumberFormat di setiap render itu mahal.
const priceFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const ProductCardBase: React.FC<ProductCardProps> = ({
  product,
  onPress,
  style,
  isWishlisted = false,
  onToggleWishlist,
}) => {
  const { colors, isDark } = useAppTheme();

  const formattedPrice = priceFormatter.format(product.price);

  // Tambahkan info NIM ke label aksesibilitas jika terverifikasi
  const nimSuffix = product.isNIMVerified
    ? ', penjual terverifikasi NIM'
    : ', penjual belum terverifikasi';

  const wishlistLabel = isWishlisted
    ? `Hapus ${product.title} dari wishlist`
    : `Simpan ${product.title} ke wishlist`;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.cardContainer,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
        pressed && styles.cardPressed,
      ]}
      onPress={() => onPress?.(product)}
      accessibilityRole="button"
      accessibilityLabel={`${product.title}, harga ${formattedPrice}, kondisi ${product.condition}, lokasi ${product.location}, penjual ${product.sellerName}${nimSuffix}`}
      accessibilityHint="Ketuk untuk melihat detail barang dan menghubungi penjual"
    >
      {/* Gambar Produk — dekoratif, diabaikan screen reader */}
      <View
        style={[styles.imageWrapper, { backgroundColor: colors.surfaceMuted }]}
        importantForAccessibility="no"
      >
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.productImage}
            resizeMode="cover"
            importantForAccessibility="no"
            accessibilityElementsHidden
          />
        ) : (
          <View style={styles.imagePlaceholder} importantForAccessibility="no">
            <Ionicons name="cube-outline" size={38} color={colors.accentText} />
            <Text style={[styles.imagePlaceholderText, { color: colors.textSecondary }]}>
              Foto demo
            </Text>
          </View>
        )}
        {/* Badge Kondisi */}
        <View style={styles.conditionBadge} importantForAccessibility="no">
          <Text style={styles.conditionText} importantForAccessibility="no">
            {product.condition}
          </Text>
        </View>

        {/* Tombol Wishlist (ikon hati) — tampil hanya bila onToggleWishlist diberikan */}
        {onToggleWishlist && (
          <Pressable
            style={({ pressed }) => [
              styles.heartButton,
              { backgroundColor: 'rgba(255, 255, 255, 0.94)' },
              pressed && styles.heartButtonPressed,
            ]}
            onPress={(e) => {
              // Mencegah event naik ke Pressable kartu (agar tidak trigger onPress kartu)
              e.stopPropagation?.();
              onToggleWishlist(product.id);
            }}
            accessibilityRole="button"
            accessibilityLabel={wishlistLabel}
            accessibilityHint={
              isWishlisted
                ? 'Ketuk untuk menghapus barang dari wishlist'
                : 'Ketuk untuk menyimpan barang ke wishlist'
            }
            accessibilityState={{ selected: isWishlisted }}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          >
            <Ionicons
              name={isWishlisted ? 'heart' : 'heart-outline'}
              size={20}
              color={isWishlisted ? '#E11D48' : '#475569'}
              importantForAccessibility="no"
            />
          </Pressable>
        )}
      </View>

      {/* Informasi Produk — semua teks diabaikan karena label sudah lengkap di Pressable */}
      <View style={styles.contentContainer} importantForAccessibility="no">
        {/* Harga */}
        <Text
          style={[styles.priceText, { color: colors.accentText }]}
          importantForAccessibility="no"
        >
          {formattedPrice}
        </Text>

        {/* Judul Barang */}
        <Text
          style={[styles.titleText, { color: colors.textPrimary }]}
          numberOfLines={2}
          importantForAccessibility="no"
        >
          {product.title}
        </Text>

        {/* Fakultas Badge */}
        <View
          style={[styles.facultyBadge, { backgroundColor: colors.accentSoft }]}
          importantForAccessibility="no"
        >
          <Text
            style={[styles.facultyBadgeText, { color: colors.accentText }]}
            numberOfLines={1}
            importantForAccessibility="no"
          >
            {product.faculty}
          </Text>
        </View>

        {/* Lokasi COD di Kampus */}
        <View style={styles.metaRow} importantForAccessibility="no">
          <Ionicons
            name="location-sharp"
            size={13}
            color={colors.textMuted}
            importantForAccessibility="no"
          />
          <Text
            style={[styles.locationText, { color: colors.textSecondary }]}
            numberOfLines={1}
            importantForAccessibility="no"
          >
            {product.location}
          </Text>
        </View>

        {/* Penjual & Verifikasi NIM */}
        <View
          style={[styles.sellerRow, { borderTopColor: colors.border }]}
          importantForAccessibility="no"
        >
          <Text
            style={[styles.sellerNameText, { color: colors.textSecondary }]}
            numberOfLines={1}
            importantForAccessibility="no"
          >
            {product.sellerName}
          </Text>
          {product.isNIMVerified && (
            <View
              style={[
                styles.verifiedBadge,
                { backgroundColor: isDark ? '#064E3B' : '#ECFDF5' },
              ]}
              importantForAccessibility="no"
            >
              <Ionicons
                name="shield-checkmark"
                size={12}
                color={isDark ? '#34D399' : '#059669'}
                importantForAccessibility="no"
              />
              <Text
                style={[
                  styles.verifiedText,
                  { color: isDark ? '#34D399' : '#059669' },
                ]}
                importantForAccessibility="no"
              >
                NIM ✓
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    minHeight: 260,
    minWidth: 44, // Memenuhi kriteria minimum ukuran tap aksesibilitas
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  imageWrapper: {
    width: '100%',
    aspectRatio: 1.65,
    backgroundColor: '#F1F5F9',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  imagePlaceholderText: {
    fontSize: 11,
    fontWeight: '600',
  },
  conditionBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  conditionText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#0F172A',
  },
  // Tombol hati wishlist — tap target minimal 44x44 sesuai pedoman aksesibilitas
  heartButton: {
    position: 'absolute',
    top: 6,
    right: 8,
    minWidth: 44,
    minHeight: 44,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartButtonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.9 }],
  },
  contentContainer: {
    flex: 1,
    padding: 11,
    justifyContent: 'space-between',
    gap: 4,
  },
  facultyBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 1,
  },
  facultyBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1D4ED8',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  titleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A', // Kontras tinggi WCAG AAA
    lineHeight: 18,
    marginBottom: 1,
    minHeight: 36,
  },
  priceText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2563EB',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  locationText: {
    fontSize: 11,
    color: '#475569',
    flex: 1,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 6,
  },
  sellerNameText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#334155',
    flex: 1,
    marginRight: 4,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 2,
  },
  verifiedText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#059669',
  },
});

// React.memo: kartu hanya dirender ulang bila props-nya berubah.
export const ProductCard = React.memo(ProductCardBase);

export default ProductCard;