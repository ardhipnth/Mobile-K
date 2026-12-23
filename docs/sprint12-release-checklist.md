# Sprint 12 — Release Candidate Checklist (KampusMarket)

Dokumen ini digunakan untuk memverifikasi kesiapan rilis (*Release Candidate*) aplikasi **KampusMarket** sebelum distribusi APK/AAB.

---

## 1. Final QA Checklist

> **Petunjuk:** Isi kolom **Status** (`Lulus` / `Gagal`), **Bukti** (screenshot / log / rekaman perangkat), dan **Catatan** setelah pengujian langsung di perangkat fisik.

| No | Butir Pengujian | Kriteria Penerimaan | Status | Bukti | Catatan |
|---|---|---|---|---|---|
| 1 | Fitur Utama | Login, daftar barang di Beranda, tambah/hapus Wishlist, edit nama tampilan di Profil, dan toggle tema di Pengaturan berjalan normal. | | | |
| 2 | Navigasi | Seluruh rute (`/(auth)/login`, `/(auth)/register`, `/(tabs)`, `/(tabs)/profile`, `/(tabs)/sensor`, `/wishlist`, `/lokasi`, `/peta`, `/notifikasi`, `/settings`) dapat dibuka dan tombol kembali berfungsi tanpa error. | | | |
| 3 | API dan Konektivitas | State loading, error dengan tombol "Coba Lagi", dan data kosong tampil konsisten; timeout 15 detik dan mode offline menampilkan pesan ramah tanpa URL/token. | | | |
| 4 | Permission Perangkat | Izin lokasi foreground dan izin notifikasi ditangani baik untuk kondisi diizinkan, ditolak, maupun diblokir (dengan tombol Buka Pengaturan). | | | |
| 5 | Notifikasi | Registrasi Expo Push Token berhasil di development/production build; mengetuk notifikasi mengarahkan ke rute tujuan (termasuk saat belum login/cold start). | | | |
| 6 | Lokasi & Sensor | Halaman Lokasi Saya (koordinat + reverse geocoding), Peta Kampus (geofence foreground), dan Sensor Gerak (accelerometer 500 ms + cleanup) berjalan tanpa kebocoran memori. | | | |
| 7 | Kompatibilitas Ukuran Layar | Tata letak rapi di layar ponsel portrait/landscape maupun tablet (`maxWidth: 720` terpusat di Home, Wishlist, Settings), tidak terpotong notch/navigation bar. | | | |
| 8 | Tidak Ada Error Kritis | Tidak ada crash saat penggunaan normal, ErrorBoundary menampilkan pesan ramah jika terjadi error tak terduga, dan tidak ada token/secret tercetak di log. | | | |

---

## 2. Definition of Done (DoD)

| No | Kriteria | Keterangan | Status |
|---|---|---|---|
| 1 | Typecheck bersih | `npx tsc --noEmit` lulus dengan 0 error. | |
| 2 | Audit keamanan selesai | Tidak ada `service_role`, `private_key`, atau API key hardcoded di source; semua URL memakai HTTPS; log diagnostik dibungkus `__DEV__`. | |
| 3 | Konfigurasi environment siap | `env.ts` memvalidasi variabel `EXPO_PUBLIC_*` dan menampilkan layar fallback aman bila tidak lengkap di build production. | |
| 4 | Identitas rilis terpasang | `app.json` memakai nama `"KampusMarket"`, versi `"1.0.0"`, dan `eas.json` memiliki profil `development` dan `production` (`apk`). | |
| 5 | Error handling & timeout aktif | `authFetch` memiliki timeout 15 detik dan `ErrorBoundary` terpasang di root layout. | |
| 6 | Safe area & responsif terpenuhi | Seluruh layar memakai `SafeAreaView` dan konten utama dibatasi `maxWidth: 720` pada layar lebar. | |
| 7 | Aksesibilitas terjaga | Elemen interaktif memiliki `accessibilityLabel`, `accessibilityRole`, dan ukuran tap minimal `44x44`. | |
| 8 | Build APK/AAB teruji | Build production (`eas build --profile production`) berhasil dipasang dan diuji di perangkat Android fisik. | |

---

## 3. Catatan Bug

| Nomor | Deskripsi | Langkah Reproduksi | Status |
|---|---|---|---|
| BUG-01 | | | |
| BUG-02 | | | |
| BUG-03 | | | |
