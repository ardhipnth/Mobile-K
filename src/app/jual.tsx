import { useUserProfile } from '@/context/UserProfileContext';
import { createProduct, uploadProductImage } from '@/services/sellServise';
import { useAppTheme } from '@/utils/appTheme';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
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

const FACULTIES = ['FEB', 'Fakultas Teknik', 'Kedokteran', 'FISIP', 'MIPA', 'Umum'];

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
    const insets = useSafeAreaInsets();
    const { colors } = useAppTheme();
    const { displayName } = useUserProfile();

    const [title, setTitle] = useState('');
    const [price, setPrice] = useState('');
    const [faculty, setFaculty] = useState('');
    const [condition, setCondition] = useState('');
    const [location, setLocation] = useState('');
    const [image, setImage] = useState<PickedImage | null>(null);
    const [submitting, setSubmitting] = useState(false);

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
                Alert.alert('Foto tidak terbaca', 'Coba pilih foto lain.');
                return;
            }
            setImage({
                uri: asset.uri,
                base64: asset.base64,
                mimeType: asset.mimeType ?? null,
            });
        } catch {
            Alert.alert('Gagal membuka galeri', 'Izinkan akses foto di pengaturan lalu coba lagi.');
        }
    };

    const handleSubmit = async () => {
        const priceNumber = parseInt(price, 10);
        if (title.trim().length < 3) {
            Alert.alert('Nama barang belum lengkap', 'Isi nama barang minimal 3 huruf.');
            return;
        }
        if (!priceNumber || priceNumber <= 0) {
            Alert.alert('Harga belum benar', 'Isi harga dengan angka lebih dari 0.');
            return;
        }
        if (!faculty) {
            Alert.alert('Fakultas belum dipilih', 'Pilih kategori fakultas untuk barang ini.');
            return;
        }
        if (!condition.trim()) {
            Alert.alert('Kondisi belum diisi', 'Contoh: Mulus 90%.');
            return;
        }
        if (!location.trim()) {
            Alert.alert('Lokasi COD belum diisi', 'Contoh: Perpustakaan Pusat.');
            return;
        }
        if (!image) {
            Alert.alert('Foto belum dipilih', 'Pilih satu foto barang dari galeri.');
            return;
        }

        setSubmitting(true);
        try {
            const imageUrl = await uploadProductImage(image.base64, image.mimeType);
            await createProduct({
                title,
                price: priceNumber,
                facultyName: faculty,
                conditionDesc: condition,
                codLocation: location,
                imageUrl,
                sellerName: displayName || 'Mahasiswa',
            });
            Alert.alert(
                'Berhasil',
                'Barang sudah dipasang. Buka Beranda untuk melihatnya.',
                [{ text: 'OK', onPress: goBack }],
                { cancelable: false },
            );
        } catch (err) {
            const message =
                err instanceof Error ? err.message : 'Terjadi kesalahan. Coba lagi.';
            Alert.alert('Gagal memasang barang', message);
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
                <Text style={[styles.label, { color: colors.textSecondary }]}>Foto barang</Text>
                <Pressable
                    onPress={pickImage}
                    disabled={submitting}
                    style={[
                        styles.photoBox,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={image ? 'Ganti foto barang' : 'Pilih foto barang dari galeri'}
                >
                    {image ? (
                        <Image source={{ uri: image.uri }} style={styles.photo} resizeMode="cover" />
                    ) : (
                        <View style={styles.photoPlaceholder}>
                            <Ionicons name="image-outline" size={32} color={colors.textMuted} />
                            <Text style={{ color: colors.textMuted, marginTop: 6 }}>
                                Ketuk untuk memilih foto
                            </Text>
                        </View>
                    )}
                </Pressable>

                {/* Nama */}
                <Text style={[styles.label, { color: colors.textSecondary }]}>Nama barang</Text>
                <TextInput
                    style={inputStyle}
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Contoh: Kalkulator Casio fx-991EX"
                    placeholderTextColor={colors.textMuted}
                    maxLength={80}
                    editable={!submitting}
                    accessibilityLabel="Nama barang"
                />

                {/* Harga */}
                <Text style={[styles.label, { color: colors.textSecondary }]}>Harga (Rp)</Text>
                <TextInput
                    style={inputStyle}
                    value={price}
                    onChangeText={(t) => setPrice(t.replace(/[^0-9]/g, ''))}
                    placeholder="Contoh: 75000"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                    maxLength={9}
                    editable={!submitting}
                    accessibilityLabel="Harga barang dalam rupiah"
                />
                {price ? (
                    <Text style={{ color: colors.textMuted, marginTop: 4, fontSize: 12 }}>
                        {priceFormatter.format(parseInt(price, 10) || 0)}
                    </Text>
                ) : null}

                {/* Fakultas */}
                <Text style={[styles.label, { color: colors.textSecondary }]}>Kategori fakultas</Text>
                <View style={styles.chipRow}>
                    {FACULTIES.map((f) => {
                        const selected = faculty === f;
                        return (
                            <Pressable
                                key={f}
                                onPress={() => setFaculty(f)}
                                disabled={submitting}
                                style={[
                                    styles.chip,
                                    {
                                        backgroundColor: selected ? '#2563EB' : colors.surface,
                                        borderColor: selected ? '#2563EB' : colors.border,
                                    },
                                ]}
                                accessibilityRole="button"
                                accessibilityLabel={`Fakultas ${f}`}
                                accessibilityState={{ selected }}
                            >
                                <Text
                                    style={{
                                        color: selected ? '#FFFFFF' : colors.textPrimary,
                                        fontWeight: '600',
                                        fontSize: 13,
                                    }}
                                >
                                    {f}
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
                    onChangeText={setCondition}
                    placeholder="Contoh: Mulus 90%"
                    placeholderTextColor={colors.textMuted}
                    maxLength={40}
                    editable={!submitting}
                    accessibilityLabel="Kondisi barang"
                />

                {/* Lokasi COD */}
                <Text style={[styles.label, { color: colors.textSecondary }]}>Lokasi COD di kampus</Text>
                <TextInput
                    style={inputStyle}
                    value={location}
                    onChangeText={setLocation}
                    placeholder="Contoh: Perpustakaan Pusat"
                    placeholderTextColor={colors.textMuted}
                    maxLength={60}
                    editable={!submitting}
                    accessibilityLabel="Lokasi COD di kampus"
                />

                {/* Tombol */}
                <Pressable
                    onPress={handleSubmit}
                    disabled={submitting}
                    style={[styles.submitButton, submitting && { opacity: 0.7 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Pasang barang untuk dijual"
                >
                    {submitting ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.submitText}>Pasang Barang</Text>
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
        backgroundColor: '#2563EB',
        borderRadius: 12,
        minHeight: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});