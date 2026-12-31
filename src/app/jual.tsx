import { UMM_COD_LOCATIONS } from '@/constants/campus';
import { MARKET_CATEGORIES } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useUserProfile } from '@/context/UserProfileContext';
import { getProductById, updateProduct } from '@/services/productService';
import { createProduct, uploadProductImage } from '@/services/sellServise';
import { useAppTheme } from '@/utils/appTheme';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const priceFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const CONDITION_PRESETS = ['Baru', 'Sangat Baik', 'Bekas', 'Minus'];

interface PickedImage {
  uri: string;
  base64: string;
  mimeType: string | null;
}

export default function JualScreen() {
  const router = useRouter();
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { displayName } = useUserProfile();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [faculty, setFaculty] = useState('');
  const [condition, setCondition] = useState('');
  const [location, setLocation] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [image, setImage] = useState<PickedImage | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [existingImageUrl, setExistingImageUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;
    let active = true;
    getProductById(productId)
      .then((product) => {
        if (!active) return;
        if (!product || product.sellerId !== user?.id) {
          setFormError('Barang tidak ditemukan atau bukan milik akun ini.');
          return;
        }
        setTitle(product.title);
        setPrice(String(product.price));
        setFaculty(product.faculty);
        setCondition(product.condition);
        setLocation(product.location);
        setExistingImageUrl(product.imageUrl);
      })
      .catch((error: unknown) => {
        if (active) {
          setFormError(
            error instanceof Error ? error.message : 'Gagal memuat data barang.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [productId, user?.id]);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as any);
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.5,
        base64: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64) {
        setFormError('Foto tidak terbaca. Coba pilih foto lain.');
        return;
      }
      setFormError(null);
      setImage({
        uri: asset.uri,
        base64: asset.base64,
        mimeType: asset.mimeType ?? null,
      });
    } catch {
      setFormError('Gagal membuka galeri. Periksa izin foto lalu coba lagi.');
    }
  };

  const handleSubmit = async () => {
    const priceNumber = parseInt(price, 10);
    if (title.trim().length < 3) {
      setFormError('Isi judul barang minimal 3 huruf.');
      return;
    }
    if (!priceNumber || priceNumber <= 0) {
      setFormError('Isi harga dengan angka lebih dari 0.');
      return;
    }
    if (!faculty) {
      setFormError('Pilih kategori fakultas untuk barang ini.');
      return;
    }
    if (!condition.trim()) {
      setFormError('Pilih atau isi kondisi barang.');
      return;
    }
    if (!location.trim()) {
      setFormError('Isi titik COD yang umum di area kampus.');
      return;
    }

    setSubmitting(true);
    try {
      const imageUrl = image
        ? await uploadProductImage(image.base64, image.mimeType)
        : existingImageUrl;
      if (productId) {
        await updateProduct(productId, {
          title: title.trim(),
          price: priceNumber,
          faculty,
          condition: condition.trim(),
          location: location.trim(),
          imageUrl,
        });
      } else {
        await createProduct({
          title,
          price: priceNumber,
          facultyName: faculty,
          conditionDesc: condition,
          codLocation: location,
          imageUrl,
          sellerName: displayName || 'Mahasiswa',
          sellerId: user?.id ?? '',
        });
      }
      goBack();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Terjadi kesalahan. Coba lagi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      color: colors.textPrimary,
    },
  ];

  const previewUri = image?.uri || existingImageUrl;

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle={colors.statusBarStyle} />

      {/* ── Header Pasang Iklan Baru ────────────────────────────────────── */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 8,
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={goBack}
          style={styles.closeButton}
          accessibilityRole="button"
          accessibilityLabel="Tutup formulir pasang iklan"
          accessibilityHint="Kembali tanpa menyimpan perubahan"
        >
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {productId ? 'Edit Iklan Barang' : 'Pasang Iklan Baru'}
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
            Lengkapi detail barang bekasmu
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Foto Barang */}
        <View style={styles.photoRow}>
          <Pressable
            onPress={pickImage}
            disabled={submitting}
            style={[
              styles.photoPickerCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            accessibilityRole="button"
            accessibilityLabel={previewUri ? 'Ganti foto barang' : 'Tambah foto barang'}
            accessibilityHint="Memilih gambar dari galeri untuk diunggah ke Supabase"
          >
            <Ionicons name="camera-outline" size={26} color={colors.textSecondary} />
            <Text style={[styles.photoPickerTitle, { color: colors.textPrimary }]}>
              Tambah Foto Barang
            </Text>
            <Text style={[styles.photoPickerSub, { color: colors.textMuted }]}>
              (Opsional)
            </Text>
          </Pressable>

          {previewUri ? (
            <View
              style={[
                styles.photoPreviewBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Image
                source={{ uri: previewUri }}
                style={styles.photoPreview}
                resizeMode="cover"
              />
            </View>
          ) : null}
        </View>

        {formError ? (
          <View
            style={[
              styles.errorBanner,
              { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
            ]}
          >
            <Text
              style={[styles.errorText, { color: colors.danger }]}
              accessibilityRole="alert"
            >
              {formError}
            </Text>
          </View>
        ) : null}

        {/* Judul Barang */}
        <Text style={[styles.label, { color: colors.textPrimary }]}>Judul Barang</Text>
        <TextInput
          style={inputStyle}
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            setFormError(null);
          }}
          placeholder="Sepeda Lipat Polygon Urbano - Siap Pakai"
          placeholderTextColor={colors.textMuted}
          maxLength={80}
          editable={!submitting}
          accessibilityLabel="Judul barang"
          accessibilityRole="text"
          accessibilityHint="Masukkan nama barang yang ingin dijual"
        />

        {/* Kategori */}
        <Text style={[styles.label, { color: colors.textPrimary }]}>Kategori</Text>
        <View style={styles.chipRow}>
          {MARKET_CATEGORIES.map((category) => {
            const selected = faculty === category.value;
            return (
              <Pressable
                key={category.id}
                onPress={() => {
                  setFaculty(category.value);
                  setFormError(null);
                }}
                disabled={submitting}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.accentSoft : colors.surface,
                    borderColor: selected ? colors.accent : colors.border,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Kategori ${category.label}`}
                accessibilityHint="Memilih kategori barang"
                accessibilityState={{ selected }}
              >
                <Text
                  style={{
                    color: selected ? colors.accentText : colors.textPrimary,
                    fontWeight: '600',
                    fontSize: 13,
                  }}
                >
                  {category.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Harga (Rp) */}
        <Text style={[styles.label, { color: colors.textPrimary }]}>Harga (Rp)</Text>
        <TextInput
          style={inputStyle}
          value={price}
          onChangeText={(t) => {
            setPrice(t.replace(/[^0-9]/g, ''));
            setFormError(null);
          }}
          placeholder="Rp 150.000"
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          maxLength={9}
          editable={!submitting}
          accessibilityLabel="Harga barang dalam rupiah"
          accessibilityRole="text"
          accessibilityHint="Masukkan harga dalam angka rupiah"
        />
        {price ? (
          <Text style={{ color: colors.accentText, marginTop: 4, fontSize: 12, fontWeight: '600' }}>
            {priceFormatter.format(parseInt(price, 10) || 0)}
          </Text>
        ) : null}

        {/* Kondisi */}
        <Text style={[styles.label, { color: colors.textPrimary }]}>Kondisi</Text>
        <View style={styles.chipRow}>
          {CONDITION_PRESETS.map((preset) => {
            const selected = condition === preset;
            return (
              <Pressable
                key={preset}
                onPress={() => {
                  setCondition(preset);
                  setFormError(null);
                }}
                disabled={submitting}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.accentSoft : colors.surface,
                    borderColor: selected ? colors.accent : colors.border,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Kondisi ${preset}`}
                accessibilityHint={`Menandai kondisi barang ${preset}`}
                accessibilityState={{ selected }}
              >
                <Text
                  style={{
                    color: selected ? colors.accentText : colors.textPrimary,
                    fontWeight: '600',
                    fontSize: 13,
                  }}
                >
                  {preset}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <TextInput
          style={[inputStyle, { marginTop: 8 }]}
          value={condition}
          onChangeText={(value) => {
            setCondition(value);
            setFormError(null);
          }}
          placeholder="Atau tulis detail kondisi (mis. Bekas 90% Mulus)"
          placeholderTextColor={colors.textMuted}
          maxLength={40}
          editable={!submitting}
          accessibilityLabel="Detail kondisi barang"
          accessibilityRole="text"
          accessibilityHint="Jelaskan kondisi barang secara singkat"
        />

        {/* Titik COD Kampus (Dropdown resmi Kampus 3 UMM + input kustom) */}
        <Text style={[styles.label, { color: colors.textPrimary }]}>Titik COD Kampus</Text>
        <Pressable
          onPress={() => setLocationModalVisible(true)}
          disabled={submitting}
          style={[
            styles.dropdownButton,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            location
              ? `Titik COD Kampus terpilih: ${location}. Ketuk untuk ubah`
              : 'Pilih titik COD Kampus 3 UMM'
          }
          accessibilityHint="Membuka daftar titik lokasi resmi Kampus 3 UMM"
        >
          <Text
            style={{
              fontSize: 14,
              color: location ? colors.textPrimary : colors.textMuted,
              flex: 1,
            }}
            numberOfLines={1}
          >
            {location || 'Pilih titik COD Kampus 3 UMM (mis. Gazebo GKB 4)'}
          </Text>
          <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
        </Pressable>

        {/* Toggle Pembeli Mahasiswa Terverifikasi */}
        <View
          style={[
            styles.verifiedRow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.verifiedText, { color: colors.textPrimary }]}>
            Hanya untuk mahasiswa terverifikasi KTM
          </Text>
          <Switch
            value={verifiedOnly}
            onValueChange={setVerifiedOnly}
            trackColor={{ false: colors.border, true: colors.accent }}
            thumbColor="#FFFFFF"
            accessibilityLabel="Hanya untuk mahasiswa terverifikasi KTM"
            accessibilityRole="switch"
          />
        </View>

        {/* Tombol Submit */}
        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={[
            styles.submitButton,
            { backgroundColor: colors.accent },
            submitting && { opacity: 0.7 },
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            productId ? 'Simpan perubahan barang' : 'Pasang Iklan Sekarang'
          }
          accessibilityHint={
            productId
              ? 'Menyimpan perubahan listing ke Supabase'
              : 'Mengunggah listing baru ke Supabase'
          }
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitText}>
              {productId ? 'Simpan Perubahan' : 'Pasang Iklan Sekarang'}
            </Text>
          )}
        </Pressable>
      </ScrollView>

      {/* Modal Pilihan Titik COD Kampus 3 UMM */}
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
                Pilih Titik COD Kampus 3 UMM
              </Text>
              <Pressable
                onPress={() => setLocationModalVisible(false)}
                style={styles.closeButton}
                accessibilityRole="button"
                accessibilityLabel="Tutup pilihan titik COD"
                accessibilityHint="Menutup daftar lokasi"
              >
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {UMM_COD_LOCATIONS.map((spot) => {
                const selected = location === spot;
                return (
                  <Pressable
                    key={spot}
                    style={[
                      styles.modalOption,
                      {
                        borderBottomColor: colors.border,
                        backgroundColor: selected ? colors.accentSoft : 'transparent',
                      },
                    ]}
                    onPress={() => {
                      setLocation(spot);
                      setFormError(null);
                      setLocationModalVisible(false);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={spot}
                    accessibilityHint={`Memilih ${spot} sebagai titik COD`}
                    accessibilityState={{ selected }}
                  >
                    <Ionicons
                      name={selected ? 'radio-button-on' : 'location-outline'}
                      size={18}
                      color={selected ? colors.accentText : colors.textMuted}
                    />
                    <Text
                      style={{
                        fontSize: 14,
                        flex: 1,
                        color: selected ? colors.accentText : colors.textPrimary,
                        fontWeight: selected ? '700' : '500',
                      }}
                    >
                      {spot}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 6,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  content: {
    padding: 16,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  photoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
  },
  photoPickerCard: {
    flex: 1,
    minHeight: 112,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  photoPickerTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  photoPickerSub: {
    fontSize: 11,
    marginTop: 2,
  },
  photoPreviewBox: {
    width: 112,
    height: 112,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 44,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  priceInput: {
    flex: 1,
  },
  negoSwitchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
  },
  negoLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedRow: {
    marginTop: 16,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 52,
  },
  verifiedText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  submitButton: {
    marginTop: 20,
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  errorBanner: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  dropdownButton: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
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
});
