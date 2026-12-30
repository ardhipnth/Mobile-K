import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/AuthContext';
import { startConversation } from '@/services/chatService';
import { deleteProduct, getProductById } from '@/services/productService';
import type { Product } from '@/types/product';
import { useAppTheme } from '@/utils/appTheme';

const priceFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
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
      return () => {
        active = false;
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

  const isOwner = !!product && product.sellerId === user?.id;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />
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
        <View style={styles.headerButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {error ? (
          <Text style={[styles.error, { color: colors.danger }]} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        {product ? (
          <>
            {product.imageUrl ? (
              <Image
                source={{ uri: product.imageUrl }}
                style={[styles.image, { backgroundColor: colors.surfaceMuted }]}
                resizeMode="cover"
                accessibilityLabel={`Foto ${product.title}`}
              />
            ) : (
              <View
                style={[styles.image, styles.imagePlaceholder, { backgroundColor: colors.surfaceMuted }]}
                accessibilityLabel="Foto belum tersedia untuk barang demo"
                accessibilityRole="image"
              >
                <Ionicons name="cube-outline" size={56} color={colors.accentText} />
              </View>
            )}
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.faculty, { color: colors.accentText }]}>{product.faculty}</Text>
              <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">
                {product.title}
              </Text>
              <Text style={[styles.price, { color: colors.accentText }]}>
                {priceFormatter.format(product.price)}
              </Text>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Kondisi</Text>
              <Text style={[styles.value, { color: colors.textPrimary }]}>{product.condition}</Text>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Titik COD yang diusulkan penjual</Text>
              <Text style={[styles.value, { color: colors.textPrimary }]}>{product.location}</Text>
              <Text style={[styles.locationNote, { color: colors.textMuted }]}>
                Titik dan waktu final bisa disepakati bersama lewat chat.
              </Text>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Penjual</Text>
              <Text style={[styles.value, { color: colors.textPrimary }]}>{product.sellerName}</Text>
              <Text style={[styles.verification, { color: colors.textSecondary }]}>
                {product.isNIMVerified ? 'NIM terverifikasi' : 'Status NIM belum diverifikasi'}
              </Text>
            </View>
            {isOwner ? (
              <View style={styles.actions}>
                <Pressable
                  style={[styles.actionButton, { backgroundColor: colors.accent }]}
                  onPress={() => router.push(`/jual?productId=${encodeURIComponent(product.id)}` as any)}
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
              <Pressable
                style={[
                  styles.chatButton,
                  { backgroundColor: colors.accent, shadowColor: colors.accent },
                  openingChat && styles.disabled,
                ]}
                onPress={() => void handleChatWithSeller()}
                disabled={openingChat}
                accessibilityRole="button"
                accessibilityLabel={`Tanya ${product.sellerName} tentang ${product.title}`}
                accessibilityHint="Membuka chat untuk bertanya dan menyepakati detail COD"
                accessibilityState={{ disabled: openingChat, busy: openingChat }}
              >
                <Ionicons
                  name={openingChat ? 'hourglass-outline' : 'chatbubble-ellipses-outline'}
                  size={19}
                  color="#FFFFFF"
                />
                <Text style={styles.actionText}>
                  {openingChat ? 'Membuka chat…' : 'Tanya penjual'}
                </Text>
              </Pressable>
            )}
          </>
        ) : null}
      </ScrollView>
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
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 16, gap: 12 },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16 },
  imagePlaceholder: { alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: 1, borderRadius: 16, padding: 18 },
  faculty: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  title: { fontSize: 22, fontWeight: '800', marginTop: 6 },
  price: { fontSize: 20, fontWeight: '800', marginTop: 8 },
  label: { fontSize: 12, fontWeight: '600', marginTop: 16 },
  value: { fontSize: 15, marginTop: 3 },
  locationNote: { fontSize: 12, lineHeight: 18, marginTop: 5 },
  verification: { fontSize: 12, marginTop: 18 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chatButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingHorizontal: 16,
    elevation: 2,
  },
  disabled: { opacity: 0.65 },
  actionButton: {
    flex: 1,
    minWidth: 140,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  deleteButton: { backgroundColor: '#B91C1C' },
  actionText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  error: { padding: 12, fontWeight: '600' },
});
