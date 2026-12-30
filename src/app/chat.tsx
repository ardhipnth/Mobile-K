import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomNav, type TabKey } from '@/components/BottomNav';
import { useAuth } from '@/context/AuthContext';
import {
  getUserConversations,
  subscribeToUserConversations,
  type ChatConversation,
} from '@/services/chatService';
import { useAppTheme } from '@/utils/appTheme';

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export default function ChatInboxScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;
  const { colors } = useAppTheme();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    if (!userId) {
      setConversations([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setConversations(await getUserConversations(userId));
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Pesan gagal dimuat.',
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void loadConversations();
      if (!userId) return undefined;
      return subscribeToUserConversations(
        userId,
        () => void loadConversations(),
        () => setError('Koneksi realtime terputus. Tarik layar untuk memuat ulang pesan.'),
      );
    }, [loadConversations, userId]),
  );

  const handleTabPress = (tab: TabKey) => {
    if (tab === 'beranda') router.replace('/(tabs)' as never);
    if (tab === 'jual') router.push('/jual' as never);
    if (tab === 'chat') return;
    if (tab === 'profil') router.push('/(tabs)/profile' as never);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <StatusBar barStyle={colors.statusBarStyle} />
      <View style={styles.screen}>
        <View style={styles.header}>
          <View style={[styles.headerIcon, { backgroundColor: colors.accent }]}>
            <Ionicons name="chatbubble-ellipses" size={22} color="#FFFFFF" />
          </View>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Pesan
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Tanya barang dan sepakati titik COD
            </Text>
          </View>
          <Pressable
            onPress={() => void loadConversations()}
            style={[styles.refreshButton, { borderColor: colors.border }]}
            accessibilityRole="button"
            accessibilityLabel="Muat ulang percakapan"
            accessibilityHint="Memuat ulang daftar percakapan dari Supabase"
          >
            <Ionicons name="refresh" size={19} color={colors.accentText} />
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.push('/notifikasi' as never)}
          style={[
            styles.localNotice,
            { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Atur push notification balasan chat"
          accessibilityHint="Membuka pengaturan untuk mengaktifkan notifikasi pesan baru"
        >
          <Ionicons
            name="notifications-outline"
            size={16}
            color={colors.accentText}
            importantForAccessibility="no"
          />
          <Text style={[styles.localNoticeText, { color: colors.accentText }]}>
            Chat tersinkron melalui Supabase · atur notifikasi balasan
          </Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={colors.accentText}
            importantForAccessibility="no"
          />
        </Pressable>

        {error ? (
          <View style={styles.errorWrap}>
            <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            <Pressable
              onPress={() => void loadConversations()}
              style={[styles.retryButton, { borderColor: colors.border }]}
              accessibilityRole="button"
              accessibilityLabel="Coba muat pesan lagi"
              accessibilityHint="Memuat ulang daftar percakapan"
            >
              <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                Coba lagi
              </Text>
            </Pressable>
          </View>
        ) : null}

        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            conversations.length === 0 && styles.emptyList,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={loading && conversations.length > 0}
              onRefresh={() => void loadConversations()}
              tintColor={colors.accent}
            />
          }
          ListEmptyComponent={
            loading ? (
              <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
                Memuat percakapan…
              </Text>
            ) : (
              <View style={styles.emptyState}>
                <View
                  style={[
                    styles.emptyIcon,
                    { backgroundColor: colors.accentSoft },
                  ]}
                >
                  <Ionicons
                    name="chatbubbles-outline"
                    size={30}
                    color={colors.accentText}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                  Belum ada percakapan
                </Text>
                <Text style={[styles.emptyMessage, { color: colors.textSecondary }]}>
                  Buka detail barang lalu pilih “Tanya penjual” untuk memulai chat.
                </Text>
                <Pressable
                  onPress={() => router.replace('/(tabs)' as never)}
                  style={[styles.browseButton, { backgroundColor: colors.accent }]}
                  accessibilityRole="button"
                  accessibilityLabel="Jelajahi barang"
                  accessibilityHint="Kembali ke beranda untuk memilih barang dan menghubungi penjual"
                >
                  <Text style={styles.browseText}>Jelajahi barang</Text>
                </Pressable>
              </View>
            )
          }
          renderItem={({ item }) => {
            const isBuyer = item.buyerId === user?.id;
            const otherName = isBuyer ? item.sellerName : item.buyerName;
            const lastMessage = item.lastMessage;
            return (
              <Pressable
                style={({ pressed }) => [
                  styles.conversationCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && styles.pressed,
                ]}
                onPress={() => router.push(`/chat/${item.id}` as never)}
                accessibilityRole="button"
                accessibilityLabel={`Chat dengan ${otherName} tentang ${item.productTitle}`}
                accessibilityHint="Buka percakapan dan sepakati detail transaksi"
              >
                {item.productImageUrl ? (
                  <Image
                    source={{ uri: item.productImageUrl }}
                    style={styles.productImage}
                    resizeMode="cover"
                    accessibilityLabel={`Foto ${item.productTitle}`}
                  />
                ) : (
                  <View
                    style={[
                      styles.productImage,
                      styles.imagePlaceholder,
                      { backgroundColor: colors.surfaceMuted },
                    ]}
                    accessibilityRole="image"
                    accessibilityLabel="Foto barang belum tersedia"
                  >
                    <Ionicons
                      name="cube-outline"
                      size={22}
                      color={colors.textMuted}
                    />
                  </View>
                )}
                <View style={styles.conversationBody}>
                  <View style={styles.conversationTop}>
                    <Text
                      style={[styles.otherName, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {otherName}
                    </Text>
                    <Text style={[styles.time, { color: colors.textMuted }]}>
                      {formatTime(item.updatedAt)}
                    </Text>
                  </View>
                  <Text
                    style={[styles.productTitle, { color: colors.accentText }]}
                    numberOfLines={1}
                  >
                    {item.productTitle}
                  </Text>
                  <Text
                    style={[styles.preview, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {lastMessage
                      ? lastMessage.kind === 'image'
                        ? '📷 Foto'
                        : lastMessage.kind === 'location'
                          ? lastMessage.latitude !== undefined
                            ? '📍 Lokasi saat ini'
                            : `📍 Usulan COD: ${lastMessage.body}`
                          : lastMessage.body
                      : 'Mulai percakapan tentang barang ini'}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                  importantForAccessibility="no"
                />
              </Pressable>
            );
          }}
        />
      </View>
      <BottomNav activeTab="chat" onTabPress={handleTabPress} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  screen: { flex: 1, width: '100%', maxWidth: 900, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  title: { fontSize: 21, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 3 },
  refreshButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 14,
  },
  localNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 12,
  },
  localNoticeText: { flex: 1, fontSize: 12, fontWeight: '600' },
  listContent: { paddingHorizontal: 16, paddingBottom: 20, gap: 10 },
  emptyList: { flexGrow: 1, justifyContent: 'center' },
  emptyState: { alignItems: 'center', paddingHorizontal: 28, paddingVertical: 28 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', textAlign: 'center', marginTop: 14 },
  emptyMessage: { fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 6 },
  browseButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  browseText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  conversationCard: {
    minHeight: 94,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderRadius: 16,
  },
  productImage: { width: 60, height: 60, borderRadius: 12 },
  imagePlaceholder: { alignItems: 'center', justifyContent: 'center' },
  conversationBody: { flex: 1, gap: 3 },
  conversationTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  otherName: { flex: 1, fontSize: 14, fontWeight: '800' },
  time: { fontSize: 11 },
  productTitle: { fontSize: 12, fontWeight: '700' },
  preview: { fontSize: 12 },
  errorWrap: { marginHorizontal: 16, padding: 12 },
  errorText: { fontSize: 13, fontWeight: '600' },
  retryButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 10,
  },
  pressed: { opacity: 0.82 },
});
