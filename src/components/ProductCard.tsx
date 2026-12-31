import React from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/utils/appTheme';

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
   * Props opsional: bila tidak diberikan, ikon hati tidak ditampilkan.
   */
  onToggleWishlist?: (productId: string) => void;
}

function getShortConditionBadge(condition: string): string {
  const lower = condition.trim().toLowerCase();
  if (!lower) return 'TERSEDIA';
  if (lower.includes('ready')) return 'READY';
  if (lower.includes('baru')) return 'BARU';
  if (lower.includes('mulus') || lower.includes('sangat baik')) return 'MULUS';
  if (lower.includes('minus')) return 'MINUS';
  return condition.trim().split(' ')[0].toUpperCase().slice(0, 10);
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onPress,
  style,
  isWishlisted = false,
  onToggleWishlist,
}) => {
  const { colors } = useAppTheme();

  const formattedPrice = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(product.price);

  const nimSuffix = product.isNIMVerified
    ? ', penjual terverifikasi KTM'
    : ', penjual belum terverifikasi';

  const wishlistLabel = isWishlisted
    ? `Hapus ${product.title} dari wishlist`
    : `Simpan ${product.title} ke wishlist`;

  const shortBadge = getShortConditionBadge(product.condition);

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
      {/* Gambar Produk dengan 2 overlay: kondisi (kiri atas) & hati wishlist (kanan atas) */}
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
            <Ionicons name="cube-outline" size={32} color={colors.accentText} />
          </View>
        )}

        {/* Overlay kiri atas: Badge kondisi/status singkat */}
        <View style={styles.conditionBadge} importantForAccessibility="no">
          <Text style={styles.conditionText} importantForAccessibility="no">
            {shortBadge}
          </Text>
        </View>

        {/* Overlay kanan atas: Tombol bulat putih ikon hati wishlist */}
        {onToggleWishlist && (
          <Pressable
            style={({ pressed }) => [
              styles.heartButton,
              pressed && styles.heartButtonPressed,
            ]}
            onPress={(e) => {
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
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons
              name={isWishlisted ? 'heart' : 'heart-outline'}
              size={18}
              color={isWishlisted ? '#E11D48' : '#334155'}
              importantForAccessibility="no"
            />
          </Pressable>
        )}
      </View>

      {/* Informasi Produk di bawah foto */}
      <View style={styles.contentContainer} importantForAccessibility="no">
        {/* Harga bold biru */}
        <Text
          style={[styles.priceText, { color: colors.accentText }]}
          importantForAccessibility="no"
        >
          {formattedPrice}
        </Text>

        {/* Judul Barang maks 2 baris */}
        <Text
          style={[styles.titleText, { color: colors.textPrimary }]}
          numberOfLines={2}
          importantForAccessibility="no"
        >
          {product.title}
        </Text>

        {/* Footer: ikon pin + titik COD di UMM */}
        <View style={styles.metaRow} importantForAccessibility="no">
          <Ionicons
            name="location-sharp"
            size={12}
            color={colors.textMuted}
            importantForAccessibility="no"
          />
          <Text
            style={[styles.locationText, { color: colors.textMuted }]}
            numberOfLines={1}
            importantForAccessibility="no"
          >
            {product.location}
          </Text>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    minWidth: 44,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  imageWrapper: {
    width: '100%',
    aspectRatio: 4 / 3,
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
  },
  conditionBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  conditionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  heartButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  heartButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.92 }],
  },
  contentContainer: {
    flex: 1,
    padding: 10,
    justifyContent: 'space-between',
    gap: 4,
  },
  priceText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2563EB',
  },
  titleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    lineHeight: 18,
    minHeight: 36,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  locationText: {
    fontSize: 11,
    color: '#64748B',
    flex: 1,
  },
});

export default ProductCard;
