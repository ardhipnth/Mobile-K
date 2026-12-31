# KampusMarket

Marketplace mahasiswa untuk jual beli barang bekas dan menyepakati COD di area kampus.

## Tech stack

- Expo SDK 58, React Native, TypeScript, dan Expo Router
- Supabase Auth untuk akun dan sesi login
- Supabase REST API, Realtime, dan Storage untuk listing, wishlist, serta chat
- AsyncStorage untuk cache profil
- Expo SecureStore untuk sesi login
- Expo Notifications untuk push notification balasan chat
- React Native Web untuk preview browser

## Akun

| Email | Password |
| --- | --- |
| admin@demo.com | Demo1234! |
| user@demo.com | Demo1234! |

Kedua akun demo sudah dibuat pada project Supabase yang terkonfigurasi dan merupakan akun biasa, tanpa role admin istimewa. Katalog demo saat ini berisi delapan listing. NIM belum diverifikasi oleh institusi kampus.

## Fitur

- Muat listing dari tabel `products` di Supabase.
- Buat, edit, dan hapus listing sesuai kebijakan RLS; foto diunggah ke bucket `product-images`.
- Simpan/hapus barang pada tabel `wishlist` dan tandai barang sudah dibeli.
- Pilih kategori fakultas saat memasang barang; penelusuran kategori terpisah sudah dihapus.
- Chat realtime dari detail listing, termasuk kirim foto, usulan COD, dan berbagi lokasi GPS satu kali.
- Push notification untuk pesan baru; pendaftaran dilakukan melalui Profil → Notifikasi.
- Registrasi dan login melalui Supabase Auth; password ditangani oleh Supabase.
- Dukungan aksesibilitas untuk kontrol utama.

Verifikasi NIM institusi belum terhubung. Push notification harus diuji pada development build/APK perangkat fisik; Expo Go dan web tidak mendukung push remote.

## Lokasi COD dan chat

Saat memasang barang, penjual menulis usulan titik COD berupa area umum yang ramai di kampus, bukan alamat rumah. Pembeli dapat bertanya dari detail barang, lalu kedua pihak menyepakati titik dan waktu final lewat chat. Tombol lokasi di chat membagikan koordinat GPS saat ini satu kali setelah izin diberikan; koordinat hanya dapat dibaca oleh peserta percakapan.

## Menjalankan aplikasi

```bash
npm ci
npx expo start
```

Untuk preview browser:

```bash
npx expo start --web
```

Untuk membuat hasil web statis:

```bash
npx expo export --platform web
```

Salin `.env.example` menjadi `.env`, lalu isi URL HTTPS project Supabase dan publishable key. Jangan pernah memasukkan service-role key ke variabel `EXPO_PUBLIC_*`. Tabel `products` dan `wishlist`, kebijakan RLS, serta bucket Storage `product-images` harus sudah disiapkan pada project Supabase. Akun demo perlu dibuat di Supabase Auth secara terpisah.

### Mengaktifkan chat realtime dan push

1. Jalankan isi [`supabase/migrations/20261230130000_chat_and_push.sql`](./supabase/migrations/20261230130000_chat_and_push.sql) melalui Supabase SQL Editor. Query ini membuat tabel chat/push, RLS, bucket privat `chat-media`, dan konfigurasi Realtime.
2. Hubungkan Supabase CLI ke project, lalu deploy Edge Function:

   ```bash
   supabase link --project-ref <project-ref>
   supabase functions deploy chat-message-push
   ```

3. Pastikan kredensial push Android/iOS sudah disiapkan di EAS. Pengguna mendaftarkan perangkat dari Profil → Notifikasi. Jangan menaruh service-role key atau kredensial push di aplikasi.

## Screenshot

![Preview web KampusMarket](./docs/screenshots/kampusmarket-web.png)

## Video Marketing & Pameran

Instagram (publik, tag `gitkarya.rajatransform.com`): https://www.instagram.com/reel/DhSR1YkuqUUaXidbZg3DJM6BF2GRd0OFqN6qTw0/?evlk=eDlrOWttaTg4ZTZ4

## Rilis

APK dan `web-dist.zip` akan tersedia setelah rilis GitHub dibuat:

- [Unduh app.apk](https://github.com/ardhipnth/Mobile-K/releases/latest/download/app.apk)
- [Unduh web-dist.zip](https://github.com/ardhipnth/Mobile-K/releases/latest/download/web-dist.zip)

Profil EAS `preview` dikonfigurasi untuk APK internal. Build EAS dan pembuatan Release belum dijalankan.
