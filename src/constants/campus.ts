/**
 * campus.ts — Konstanta Area Kampus 3 UMM KampusMarket
 *
 * Digunakan untuk:
 *  - Pilihan titik COD resmi Kampus 3 UMM (Beranda, Detail Barang, Pasang Iklan)
 *  - Geofencing (CAMPUS_CENTER & CAMPUS_RADIUS_M)
 */

export interface LatLng {
  latitude: number;
  longitude: number;
}

/**
 * Titik pusat Kampus 3 UMM, Malang.
 */
export const CAMPUS_CENTER: LatLng = {
  latitude: -7.9214,
  longitude: 112.5975,
};

/**
 * Radius geofence kampus dalam meter.
 */
export const CAMPUS_RADIUS_M = 500;

/** Default label lokasi di Beranda */
export const CAMPUS_NAME = 'Kampus 3 UMM';

/** Titik lokasi COD resmi di lingkungan Kampus 3 UMM */
export const UMM_COD_LOCATIONS: readonly string[] = [
  'Gazebo GKB 4',
  'Gazebo GKB 3',
  'GKB 1',
  'GKB 2',
  'Perpustakaan Pusat UMM',
  'Masjid AR Fachruddin',
  'Helipad UMM',
  'Area Kantin Kampus 3 UMM',
  'Lobby / Area Dome UMM',
  'Gerbang Depan Kampus 3 UMM',
];

/** Daftar opsi filter lokasi di modal header Beranda */
export const UMM_FILTER_LOCATIONS: readonly string[] = [
  'Semua Area UMM',
  ...UMM_COD_LOCATIONS,
];
