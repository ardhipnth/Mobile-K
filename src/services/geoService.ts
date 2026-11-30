/**
 * geoService.ts — Layanan Reverse Geocoding & Geofencing KampusMarket
 *
 * Menyediakan:
 *  - reverseGeocode(lat, lng)   : mengubah koordinat menjadi alamat manusiawi
 *  - distanceInMeters(a, b)     : menghitung jarak dua titik dengan Haversine
 *  - isInsideCampus(lat, lng)   : menentukan apakah posisi berada di geofence kampus
 *
 * PENTING: tidak ada console.log koordinat atau alamat di sini.
 */

import * as Location from 'expo-location';
import { CAMPUS_CENTER, CAMPUS_RADIUS_M, type LatLng } from '@/constants/campus';

// ─── Reverse Geocoding ────────────────────────────────────────────────────────

/**
 * Mengubah koordinat latitude/longitude menjadi alamat yang mudah dibaca.
 * Field kosong di-skip secara otomatis.
 *
 * @returns String alamat (mis. "Jl. Margonda Raya, Beji, Kota Depok, Jawa Barat 16424")
 *          atau "Alamat tidak ditemukan" bila hasil kosong.
 * @throws Error dengan pesan Bahasa Indonesia bila API gagal.
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<string> {
  try {
    const results = await Location.reverseGeocodeAsync({ latitude, longitude });

    if (!results || results.length === 0) {
      return 'Alamat tidak ditemukan';
    }

    const r = results[0];

    // Susun bagian alamat — lewati yang null/undefined/kosong
    const parts: string[] = [];

    // Nama jalan + nomor
    const street = [r.street, r.streetNumber].filter(Boolean).join(' ').trim();
    if (street) parts.push(street);

    // Kelurahan / subregion
    if (r.district) parts.push(r.district);

    // Kecamatan (subregion lebih spesifik, hasilnya berbeda antar platform)
    if (r.subregion && r.subregion !== r.district) parts.push(r.subregion);

    // Kota
    if (r.city) parts.push(r.city);

    // Provinsi
    if (r.region) parts.push(r.region);

    // Kode pos
    if (r.postalCode) parts.push(r.postalCode);

    if (parts.length === 0) {
      return 'Alamat tidak ditemukan';
    }

    return parts.join(', ');
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : 'Terjadi kesalahan tidak dikenal';
    throw new Error(`Gagal mengambil alamat: ${msg}`);
  }
}

// ─── Geofencing (foreground, tanpa TaskManager) ────────────────────────────────

/** Jari-jari bumi dalam meter */
const EARTH_RADIUS_M = 6_371_000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Menghitung jarak antara dua titik geografis menggunakan rumus Haversine.
 *
 * @returns Jarak dalam meter (bilangan bulat dibulatkan ke bawah).
 */
export function distanceInMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.latitude)) *
      Math.cos(toRad(b.latitude)) *
      sinDLng * sinDLng;

  return Math.round(2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h)));
}

/**
 * Menentukan apakah posisi berada di dalam geofence kampus.
 *
 * @returns `true` bila jarak ke CAMPUS_CENTER ≤ CAMPUS_RADIUS_M.
 */
export function isInsideCampus(latitude: number, longitude: number): boolean {
  const dist = distanceInMeters({ latitude, longitude }, CAMPUS_CENTER);
  return dist <= CAMPUS_RADIUS_M;
}
