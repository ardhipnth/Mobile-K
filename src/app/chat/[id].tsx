import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/AuthContext';
import {
  getUserConversation,
  sendChatImage,
  sendChatMessage,
  subscribeToConversation,
  type ChatConversation,
  type ChatMessage,
} from '@/services/chatService';
import { useAppTheme } from '@/utils/appTheme';

function formatMessageTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export default function ChatThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;
  const { colors } = useAppTheme();
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const [conversation, setConversation] = useState<ChatConversation | null>(null);
  const [draft, setDraft] = useState('');
  const [locationDraft, setLocationDraft] = useState('');
  const [showLocationEditor, setShowLocationEditor] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pushWarning, setPushWarning] = useState<string | null>(null);

  const loadConversation = useCallback(async (showLoading = true) => {
    if (!userId || !id) {
      setError('Percakapan tidak tersedia untuk akun ini.');
      setLoading(false);
      return;
    }
    if (showLoading) setLoading(true);
    try {
      const result = await getUserConversation(userId, id);
      setConversation(result);
      if (showLoading) setLocationDraft(result.meetupLocation);
      setError(null);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Percakapan gagal dimuat.',
      );
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [id, userId]);

  useFocusEffect(
    useCallback(() => {
      void loadConversation();
      if (!userId || !id) return undefined;
      return subscribeToConversation(
        id,
        () => void loadConversation(false),
        () =>
          setError(
            'Koneksi realtime terputus. Tarik ulang layar untuk memuat pesan.',
          ),
      );
    }, [id, loadConversation, userId]),
  );

  // Scroll ke pesan terakhir saat keyboard muncul agar area ketik & pesan terbaru tetap terlihat
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });
    return () => {
      sub.remove();
    };
  }, []);

  const appendSentMessage = (message: ChatMessage) => {
    setConversation((current) => {
      if (!current || current.messages.some((item) => item.id === message.id)) {
        return current;
      }
      return {
        ...current,
        messages: [...current.messages, message],
        updatedAt: message.createdAt,
      };
    });
  };

  const sendMessage = async (
    kind: 'text' | 'location',
    body: string,
    location?: { latitude: number; longitude: number },
    closeLocationEditor = false,
  ): Promise<void> => {
    if (!user?.id || !conversation) return;
    setSending(true);
    setError(null);
    setPushWarning(null);
    try {
      const result = await sendChatMessage(
        user.id,
        conversation.id,
        body,
        kind,
        location,
      );
      appendSentMessage(result.message);
      setPushWarning(result.notificationError ?? null);
      if (kind === 'text' && !closeLocationEditor) setDraft('');
      if (closeLocationEditor) setShowLocationEditor(false);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Pesan gagal dikirim.',
      );
    } finally {
      setSending(false);
    }
  };

  const sendCurrentLocation = async () => {
    if (!user?.id || !conversation || sending) return;
    if (Platform.OS === 'web') {
      setError('Berbagi lokasi GPS tersedia di aplikasi Android atau iOS.');
      return;
    }

    setSending(true);
    setError(null);
    setPushWarning(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setError(
          permission.canAskAgain
            ? 'Izin lokasi belum diberikan. Izinkan akses lokasi untuk membagikan posisi saat ini.'
            : 'Izin lokasi diblokir. Aktifkan melalui Pengaturan perangkat.',
        );
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const result = await sendChatMessage(
        user.id,
        conversation.id,
        'Lokasi saya saat ini',
        'location',
        {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        },
      );
      appendSentMessage(result.message);
      setPushWarning(result.notificationError ?? null);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Lokasi gagal dibagikan. Periksa GPS dan coba lagi.',
      );
    } finally {
      setSending(false);
    }
  };

  const pickAndSendImage = async () => {
    if (!user?.id || !conversation || sending) return;
    setSending(true);
    setError(null);
    setPushWarning(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError(
          permission.canAskAgain
            ? 'Izin galeri belum diberikan. Izinkan akses foto untuk mengirim gambar.'
            : 'Izin galeri diblokir. Aktifkan melalui Pengaturan perangkat.',
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.75,
        base64: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64) {
        setError('Foto tidak terbaca. Pilih foto lain lalu coba lagi.');
        return;
      }
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        setError('Foto maksimal 5 MB. Pilih foto yang lebih kecil.');
        return;
      }

      const sent = await sendChatImage(
        user.id,
        conversation.id,
        asset.base64,
        asset.mimeType ?? 'image/jpeg',
        draft,
      );
      appendSentMessage(sent.message);
      setDraft('');
      setPushWarning(sent.notificationError ?? null);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Foto gagal dikirim. Periksa koneksi lalu coba lagi.',
      );
    } finally {
      setSending(false);
    }
  };

  const openSharedLocation = async (
    latitude: number,
    longitude: number,
  ): Promise<void> => {
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    try {
      await Linking.openURL(mapUrl);
    } catch {
      setError('Tautan peta tidak dapat dibuka di perangkat ini.');
    }
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/chat' as never);
  };

  const isSeller = conversation?.sellerId === user?.id;
  const otherName = conversation
    ? isSeller
      ? conversation.buyerName
      : conversation.sellerName
    : 'Percakapan';

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <StatusBar barStyle={colors.statusBarStyle} />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <View
          style={[
            styles.header,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <Pressable
            onPress={goBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke halaman sebelumnya"
            accessibilityHint="Menutup percakapan dan kembali ke halaman asal"
          >
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </Pressable>
          <View style={styles.headerText}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              {otherName}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
              Pesan tersinkron realtime
            </Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>

        {loading && !conversation ? (
          <View style={styles.centerState}>
            <ActivityIndicator color={colors.accent} />
            <Text style={[styles.stateText, { color: colors.textSecondary }]}>
              Memuat percakapan…
            </Text>
          </View>
        ) : error && !conversation ? (
          <View style={styles.centerState}>
            <Ionicons name="alert-circle-outline" size={32} color={colors.danger} />
            <Text
              style={[styles.stateText, { color: colors.danger }]}
              accessibilityRole="alert"
            >
              {error}
            </Text>
            <Pressable
              onPress={() => router.replace('/chat' as never)}
              style={[styles.backToInbox, { backgroundColor: colors.accent }]}
              accessibilityRole="button"
              accessibilityLabel="Kembali ke inbox"
              accessibilityHint="Membuka kembali daftar percakapan"
            >
              <Text style={styles.backToInboxText}>Kembali ke pesan</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {error ? (
              <Text
                style={[styles.inlineError, { color: colors.danger }]}
                accessibilityRole="alert"
              >
                {error}
              </Text>
            ) : null}
            {pushWarning ? (
              <Text
                style={[styles.pushWarning, { color: colors.textMuted }]}
                accessibilityRole="alert"
              >
                {pushWarning}
              </Text>
            ) : null}

            <FlatList
              ref={listRef}
              data={conversation?.messages ?? []}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.messages}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() =>
                listRef.current?.scrollToEnd({ animated: true })
              }
              ListHeaderComponent={
                conversation ? (
                  <View
                    style={[
                      styles.productCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.productHeading}>
                      <Ionicons
                        name="pricetag-outline"
                        size={18}
                        color={colors.accentText}
                      />
                      <Text
                        style={[
                          styles.productTitle,
                          { color: colors.textPrimary },
                        ]}
                        numberOfLines={2}
                      >
                        {conversation.productTitle}
                      </Text>
                    </View>
                    <View style={styles.locationSummary}>
                      <Ionicons
                        name="location-outline"
                        size={17}
                        color={colors.accentText}
                      />
                      <View style={styles.locationSummaryText}>
                        <Text
                          style={[
                            styles.locationLabel,
                            { color: colors.textMuted },
                          ]}
                        >
                          Titik COD yang diusulkan penjual
                        </Text>
                        <Text
                          style={[
                            styles.locationValue,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {conversation.meetupLocation}
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => {
                        setLocationDraft(conversation.meetupLocation);
                        setShowLocationEditor((visible) => !visible);
                      }}
                      style={[
                        styles.locationButton,
                        {
                          borderColor: colors.accentBorder,
                          backgroundColor: colors.accentSoft,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Tawar titik COD lain"
                      accessibilityHint="Tulis lokasi umum lain untuk dibahas dengan lawan chat"
                    >
                      <Ionicons
                        name="navigate-outline"
                        size={17}
                        color={colors.accentText}
                      />
                      <Text
                        style={[
                          styles.locationButtonText,
                          { color: colors.accentText },
                        ]}
                      >
                        Tawar titik lain
                      </Text>
                    </Pressable>
                    <Text
                      style={[
                        styles.safetyNote,
                        { color: colors.textMuted },
                      ]}
                    >
                      Lokasi GPS yang dibagikan hanya terlihat oleh anggota chat.
                      Untuk COD, pilih area umum dan jangan bagikan alamat rumah.
                    </Text>
                  </View>
                ) : undefined
              }
              ListEmptyComponent={
                <View style={styles.firstMessage}>
                  <Text
                    style={[styles.firstMessageTitle, { color: colors.textPrimary }]}
                  >
                    Mulai percakapan
                  </Text>
                  <Text style={[styles.firstMessageText, { color: colors.textSecondary }]}>
                    Tanyakan ketersediaan, kondisi barang, atau detail COD.
                  </Text>
                  <Pressable
                    onPress={() => setDraft('Halo, apakah barang ini masih tersedia?')}
                    style={[
                      styles.suggestion,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Siapkan pesan tanya ketersediaan"
                    accessibilityHint="Mengisi kolom pesan dengan pertanyaan ketersediaan barang"
                  >
                    <Text style={{ color: colors.textPrimary, fontSize: 13 }}>
                      “Halo, barang ini masih tersedia?”
                    </Text>
                  </Pressable>
                </View>
              }
              renderItem={({ item }) => {
                const mine = item.senderId === user?.id;
                const latitude = item.latitude;
                const longitude = item.longitude;
                return (
                  <View
                    style={[
                      styles.messageRow,
                      mine ? styles.messageRowMine : styles.messageRowTheirs,
                    ]}
                  >
                    <View
                      style={[
                        styles.messageBubble,
                        mine
                          ? { backgroundColor: colors.accent }
                          : {
                              backgroundColor: colors.surface,
                              borderColor: colors.border,
                            },
                      ]}
                    >
                      {item.kind === 'location' ? (
                        <View style={styles.locationMessageHeading}>
                          <Ionicons
                            name="location"
                            size={16}
                            color={mine ? '#FFFFFF' : colors.accentText}
                          />
                          <Text
                            style={[
                              styles.locationMessageLabel,
                              { color: mine ? '#FFFFFF' : colors.accentText },
                            ]}
                          >
                            {item.latitude !== undefined
                              ? 'Lokasi saat ini'
                              : 'Usulan titik COD'}
                          </Text>
                        </View>
                      ) : null}
                      {item.kind === 'image' && item.imageUrl ? (
                        <Image
                          source={{ uri: item.imageUrl }}
                          style={styles.messageImage}
                          resizeMode="cover"
                          accessibilityRole="image"
                          accessibilityLabel="Foto yang dikirim dalam chat"
                        />
                      ) : null}
                      {item.body ? (
                        <Text
                          style={[
                            styles.messageText,
                            { color: mine ? '#FFFFFF' : colors.textPrimary },
                          ]}
                        >
                          {item.body}
                        </Text>
                      ) : null}
                      {item.kind === 'location' &&
                      latitude !== undefined &&
                      longitude !== undefined ? (
                        <>
                          <Text
                            style={[
                              styles.coordinates,
                              { color: mine ? '#DBEAFE' : colors.textSecondary },
                            ]}
                          >
                            {latitude.toFixed(5)}, {longitude.toFixed(5)}
                          </Text>
                          <Pressable
                            onPress={() => void openSharedLocation(latitude, longitude)}
                            style={styles.openMapButton}
                            accessibilityRole="button"
                            accessibilityLabel="Buka lokasi di peta"
                            accessibilityHint="Membuka tautan peta ke lokasi yang dibagikan"
                          >
                            <Text
                              style={[
                                styles.openMapText,
                                { color: mine ? '#FFFFFF' : colors.accentText },
                              ]}
                            >
                              Buka peta
                            </Text>
                          </Pressable>
                        </>
                      ) : null}
                      <Text
                        style={[
                          styles.messageTime,
                          { color: mine ? '#DBEAFE' : colors.textMuted },
                        ]}
                      >
                        {formatMessageTime(item.createdAt)}
                      </Text>
                    </View>
                  </View>
                );
              }}
            />

            {showLocationEditor ? (
              <View
                style={[
                  styles.locationEditor,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[styles.editorLabel, { color: colors.textPrimary }]}
                >
                  Usulan titik COD baru
                </Text>
                <TextInput
                  style={[
                    styles.locationInput,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={locationDraft}
                  onChangeText={setLocationDraft}
                  maxLength={80}
                  placeholder="Contoh: lobi fakultas atau kantin utama"
                  placeholderTextColor={colors.textMuted}
                  editable={!sending}
                  accessibilityRole="text"
                  accessibilityLabel="Usulan lokasi COD"
                  accessibilityHint="Masukkan area umum yang ingin ditawarkan untuk COD"
                />
                <Pressable
                  onPress={() =>
                    void sendMessage(
                      'text',
                      `Titik COD yang saya usulkan: ${locationDraft.trim()}`,
                      undefined,
                      true,
                    )
                  }
                  disabled={sending || !locationDraft.trim()}
                  style={[
                    styles.sendLocationButton,
                    { backgroundColor: colors.accent },
                    (sending || !locationDraft.trim()) && styles.disabled,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Kirim usulan titik COD"
                  accessibilityHint="Mengirim lokasi ini sebagai usulan untuk disepakati bersama"
                  accessibilityState={{
                    disabled: sending || !locationDraft.trim(),
                    busy: sending,
                  }}
                >
                  <Text style={styles.sendLocationText}>Kirim usulan</Text>
                </Pressable>
              </View>
            ) : null}

            <View
              style={[
                styles.composer,
                { backgroundColor: colors.surface, borderTopColor: colors.border },
              ]}
            >
              <Pressable
                onPress={() => void pickAndSendImage()}
                disabled={sending}
                style={[
                  styles.composerAction,
                  { backgroundColor: colors.accentSoft },
                  sending && styles.disabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Kirim gambar"
                accessibilityHint="Pilih foto dari galeri untuk dikirim dalam chat"
                accessibilityState={{ disabled: sending, busy: sending }}
              >
                <Ionicons name="image-outline" size={20} color={colors.accentText} />
              </Pressable>
              <Pressable
                onPress={() => void sendCurrentLocation()}
                disabled={sending}
                style={[
                  styles.composerAction,
                  { backgroundColor: colors.accentSoft },
                  sending && styles.disabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Bagikan lokasi saat ini"
                accessibilityHint="Meminta izin GPS lalu mengirim lokasi satu kali ke percakapan ini"
                accessibilityState={{ disabled: sending, busy: sending }}
              >
                <Ionicons name="location-outline" size={20} color={colors.accentText} />
              </Pressable>
              <TextInput
                style={[
                  styles.messageInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.textPrimary,
                  },
                ]}
                value={draft}
                onChangeText={setDraft}
                placeholder="Tulis pesan…"
                placeholderTextColor={colors.textMuted}
                maxLength={500}
                multiline
                editable={!sending}
                accessibilityRole="text"
                accessibilityLabel="Pesan untuk penjual"
                accessibilityHint="Ketik pesan mengenai barang atau kesepakatan COD"
              />
              <Pressable
                onPress={() => void sendMessage('text', draft)}
                disabled={sending || !draft.trim()}
                style={[
                  styles.sendButton,
                  { backgroundColor: colors.accent },
                  (sending || !draft.trim()) && styles.disabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Kirim pesan"
                accessibilityHint="Mengirim pesan ke percakapan ini"
                accessibilityState={{
                  disabled: sending || !draft.trim(),
                  busy: sending,
                }}
              >
                <Ionicons name="send" size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  screen: { flex: 1, width: '100%', maxWidth: 860, alignSelf: 'center' },
  header: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  headerSubtitle: { fontSize: 11, marginTop: 2 },
  headerSpacer: { width: 44 },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  stateText: { fontSize: 14, textAlign: 'center' },
  backToInbox: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  backToInboxText: { color: '#FFFFFF', fontWeight: '700' },
  inlineError: { paddingHorizontal: 16, paddingTop: 8, fontSize: 13 },
  pushWarning: { paddingHorizontal: 16, paddingTop: 8, fontSize: 12 },
  messages: { flexGrow: 1, padding: 14, gap: 10 },
  productCard: { padding: 14, borderWidth: 1, borderRadius: 16, marginBottom: 8 },
  productHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  productTitle: { flex: 1, fontSize: 14, fontWeight: '800' },
  locationSummary: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12 },
  locationSummaryText: { flex: 1 },
  locationLabel: { fontSize: 11 },
  locationValue: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  locationButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 11,
  },
  locationButtonText: { fontSize: 12, fontWeight: '800' },
  safetyNote: { fontSize: 11, lineHeight: 16, marginTop: 8 },
  firstMessage: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  firstMessageTitle: { fontSize: 16, fontWeight: '800' },
  firstMessageText: { fontSize: 13, textAlign: 'center' },
  suggestion: {
    minHeight: 44,
    justifyContent: 'center',
    marginTop: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 12,
  },
  messageRow: { width: '100%', flexDirection: 'row' },
  messageRowMine: { justifyContent: 'flex-end' },
  messageRowTheirs: { justifyContent: 'flex-start' },
  messageBubble: {
    maxWidth: '84%',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderRadius: 16,
    gap: 4,
  },
  locationMessageHeading: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  locationMessageLabel: { fontSize: 11, fontWeight: '800' },
  messageText: { fontSize: 14, lineHeight: 20 },
  messageImage: { width: '100%', aspectRatio: 1.25, borderRadius: 10 },
  coordinates: { fontSize: 12, fontVariant: ['tabular-nums'] },
  openMapButton: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  openMapText: { fontSize: 13, fontWeight: '800' },
  messageTime: { alignSelf: 'flex-end', fontSize: 10 },
  locationEditor: {
    gap: 8,
    marginHorizontal: 12,
    marginBottom: 8,
    padding: 12,
    borderWidth: 1,
    borderRadius: 14,
  },
  editorLabel: { fontSize: 13, fontWeight: '700' },
  locationInput: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendLocationButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  sendLocationText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 10,
    borderTopWidth: 1,
  },
  composerAction: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  messageInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 112,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  sendButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  disabled: { opacity: 0.5 },
});
