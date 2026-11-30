/**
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
