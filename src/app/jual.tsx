import { useUserProfile } from '@/context/UserProfileContext';
import { useAuth } from '@/context/AuthContext';
import { createProduct, uploadProductImage } from '@/services/sellServise';
import { getProductById, updateProduct } from '@/services/productService';
import { FACULTY_CATEGORIES } from '@/data/categories';
import { useAppTheme } from '@/utils/appTheme';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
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
                        error instanceof Error
                            ? error.message
                            : 'Gagal memuat data barang.',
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
            setFormError('Isi nama barang minimal 3 huruf.');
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
            setFormError('Isi kondisi barang, contoh: Mulus 90%.');
            return;
        }
        if (!location.trim()) {
            setFormError('Isi usulan titik COD yang umum di area kampus.');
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

    return (
        <KeyboardAvoidingView
            style={[styles.screen, { backgroundColor: colors.surfaceMuted }]}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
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
                    style={styles.backButton}
                    accessibilityRole="button"
                    accessibilityLabel="Kembali"
                    accessibilityHint="Kembali tanpa menyimpan perubahan"
                >
                    <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
                </Pressable>
                <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
                    Jual Barang
                </Text>
            </View>

            <ScrollView
                contentContainerStyle={[
                    styles.content,
                    { paddingBottom: insets.bottom + 32 },
                ]}
                keyboardShouldPersistTaps="handled"
            >
                {/* Foto */}
                <Text style={[styles.label, { color: colors.textSecondary }]}>Foto barang (opsional)</Text>
                <Pressable
                    onPress={pickImage}
                    disabled={submitting}
                    style={[
                        styles.photoBox,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={image ? 'Ganti foto barang' : 'Pilih foto barang dari galeri'}
                    accessibilityHint="Memilih gambar untuk diunggah bersama listing ke Supabase"
                >
                    {image ? (
                        <Image source={{ uri: image.uri }} style={styles.photo} resizeMode="cover" />
                    ) : existingImageUrl ? (
                        <Image source={{ uri: existingImageUrl }} style={styles.photo} resizeMode="cover" />
                    ) : (
                        <View style={styles.photoPlaceholder}>
                            <Ionicons name="image-outline" size={32} color={colors.textMuted} />
                            <Text style={{ color: colors.textMuted, marginTop: 6 }}>
                                Ketuk untuk memilih foto; boleh dilewati
                            </Text>
                        </View>
                    )}
                </Pressable>

                {formError ? (
                    <Text
                        style={[styles.errorText, { color: colors.danger }]}
                        accessibilityRole="alert"
                    >
                        {formError}
                    </Text>
                ) : null}

                {/* Nama */}
                <Text style={[styles.label, { color: colors.textSecondary }]}>Nama barang</Text>
                <TextInput
                    style={inputStyle}
                    value={title}
                    onChangeText={(value) => {
                        setTitle(value);
                        setFormError(null);
                    }}
                    placeholder="Contoh: Kalkulator Casio fx-991EX"
                    placeholderTextColor={colors.textMuted}
                    maxLength={80}
                    editable={!submitting}
                    accessibilityLabel="Nama barang"
                    accessibilityRole="text"
                    accessibilityHint="Masukkan nama barang yang ingin dijual"
                />

                {/* Harga */}
                <Text style={[styles.label, { color: colors.textSecondary }]}>Harga (Rp)</Text>
                <TextInput
                    style={inputStyle}
                    value={price}
                    onChangeText={(t) => {
                        setPrice(t.replace(/[^0-9]/g, ''));
                        setFormError(null);
                    }}
                    placeholder="Contoh: 75000"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                    maxLength={9}
                    editable={!submitting}
                    accessibilityLabel="Harga barang dalam rupiah"
                    accessibilityRole="text"
                    accessibilityHint="Masukkan harga dalam angka rupiah"
                />
                {price ? (
                    <Text style={{ color: colors.textMuted, marginTop: 4, fontSize: 12 }}>
                        {priceFormatter.format(parseInt(price, 10) || 0)}
                    </Text>
                ) : null}

                {/* Fakultas */}
                <Text style={[styles.label, { color: colors.textSecondary }]}>Kategori fakultas</Text>
                <View style={styles.chipRow}>
                    {FACULTY_CATEGORIES.map((category) => {
                        const selected = faculty === category.faculty;
                        return (
                            <Pressable
                                key={category.id}
                                onPress={() => {
                                    setFaculty(category.faculty);
                                    setFormError(null);
                                }}
                                disabled={submitting}
                                style={[
                                    styles.chip,
                                    {
                                        backgroundColor: selected ? colors.accent : colors.surface,
                                        borderColor: selected ? colors.accent : colors.border,
                                    },
                                ]}
                                accessibilityRole="button"
                                accessibilityLabel={`Kategori ${category.name}`}
                                accessibilityHint="Memilih fakultas untuk kategori barang"
                                accessibilityState={{ selected }}
                            >
                                <Text
                                    style={{
                                        color: selected ? '#FFFFFF' : colors.textPrimary,
                                        fontWeight: '600',
                                        fontSize: 13,
                                    }}
                                >
                                    {category.name}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>

                {/* Kondisi */}
                <Text style={[styles.label, { color: colors.textSecondary }]}>Kondisi barang</Text>
                <TextInput
                    style={inputStyle}
                    value={condition}
                    onChangeText={(value) => {
                        setCondition(value);
                        setFormError(null);
                    }}
                    placeholder="Contoh: Mulus 90%"
                    placeholderTextColor={colors.textMuted}
                    maxLength={40}
                    editable={!submitting}
                    accessibilityLabel="Kondisi barang"
                    accessibilityRole="text"
                    accessibilityHint="Jelaskan kondisi barang secara singkat"
                />

                {/* Usulan titik COD */}
                <Text style={[styles.label, { color: colors.textSecondary }]}>Usulan titik COD</Text>
                <Text style={[styles.locationHelper, { color: colors.textMuted }]}>
                    Pilih area umum dan ramai, bukan alamat rumah. Titik dan waktu
                    final bisa disepakati lagi lewat chat.
                </Text>
                <TextInput
                    style={inputStyle}
                    value={location}
                    onChangeText={(value) => {
                        setLocation(value);
                        setFormError(null);
                    }}
                    placeholder="Contoh: lobi fakultas atau kantin utama"
                    placeholderTextColor={colors.textMuted}
                    maxLength={60}
                    editable={!submitting}
                    accessibilityLabel="Usulan titik COD"
                    accessibilityRole="text"
                    accessibilityHint="Masukkan area umum di kampus sebagai titik COD awal"
                />

                {/* Tombol */}
                <Pressable
                    onPress={handleSubmit}
                    disabled={submitting}
                    style={[
                        styles.submitButton,
                        { backgroundColor: colors.accent },
                        submitting && { opacity: 0.7 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={productId ? 'Simpan perubahan barang' : 'Pasang barang untuk dijual'}
                    accessibilityHint={productId ? 'Menyimpan perubahan listing ke Supabase' : 'Mengunggah listing baru ke Supabase'}
                >
                    {submitting ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.submitText}>{productId ? 'Simpan Perubahan' : 'Pasang Barang'}</Text>
                    )}
                </Pressable>
            </ScrollView>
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
    },
    backButton: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: { fontSize: 18, fontWeight: '700', marginLeft: 4 },
    content: { padding: 16 },
    label: { fontSize: 13, fontWeight: '600', marginTop: 16, marginBottom: 6 },
    locationHelper: { fontSize: 12, lineHeight: 18, marginBottom: 8 },
    input: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 15,
        minHeight: 44,
    },
    photoBox: {
        borderWidth: 1,
        borderStyle: 'dashed',
        borderRadius: 12,
        overflow: 'hidden',
        aspectRatio: 4 / 3,
    },
    photo: { width: '100%', height: '100%' },
    photoPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        borderWidth: 1,
        borderRadius: 20,
        paddingHorizontal: 14,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitButton: {
        marginTop: 24,
        borderRadius: 12,
        minHeight: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
    errorText: { marginTop: 12, fontSize: 13, fontWeight: '600' },
});