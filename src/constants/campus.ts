/**
<<<<<<< HEAD
 * campus.ts — Konstanta lokasi kampus KampusMarket
 *
 * CAMPUS_CENTER adalah nilai sementara; ganti dengan koordinat kampus
 * yang sebenarnya sebelum rilis.
 */

/** Nama area kampus yang ditampilkan di UI */
export const CAMPUS_NAME = 'Area Kampus';

/**
 * Pusat koordinat kampus (nilai sementara — ganti dengan titik kampus asli).
 * Contoh di bawah adalah Universitas Brawijaya, Malang.
 */
export const CAMPUS_CENTER = {
  latitude: -7.9666,
  longitude: 112.6326,
} as const;

/**
 * Radius area kampus dalam meter.
 * Dipakai untuk referensi batas area, bukan ditampilkan sebagai lingkaran saat ini.
 */
export const CAMPUS_RADIUS_M = 500;
=======
 * campus.ts — Konstanta Area Kampus KampusMarket
 *
 * Digunakan untuk geofencing: membandingkan posisi pengguna dengan
 * titik pusat dan radius kampus.
 */

export interface LatLng {
  latitude: number;
  longitude: number;
}

/**
 * Titik pusat kampus (ganti dengan koordinat aktual kampus).
 * Contoh di bawah menggunakan koordinat Universitas Indonesia, Depok.
 */
export const CAMPUS_CENTER: LatLng = {
  latitude: -6.3615,
  longitude: 106.8275,
};

/**
 * Radius geofence kampus dalam meter.
 * Semua posisi yang berjarak ≤ CAMPUS_RADIUS_M dari CAMPUS_CENTER
 * dianggap berada "di dalam area kampus".
 */
export const CAMPUS_RADIUS_M = 500;

/** Nama kampus untuk ditampilkan di UI */
export const CAMPUS_NAME = 'Area Kampus';
>>>>>>> d4c9beaf4f500f350d20df7634412eda3f63c89c
