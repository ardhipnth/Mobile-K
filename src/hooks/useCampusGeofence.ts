/**
 * useCampusGeofence.ts — Hook Geofencing Area Kampus (foreground)
 *
 * Alur:
 *  1. Meminta izin lokasi foreground via requestLocationPermission().
 *  2. Memulai watchPositionAsync (accuracy Balanced, distanceInterval 20 m).
 *  3. Setiap update posisi: hitung jarak ke CAMPUS_CENTER via distanceInMeters().
 *  4. Tentukan status 'inside' | 'outside' berdasarkan isInsideCampus().
 *  5. Panggil onEnter/onExit HANYA saat status berubah (edge-triggered, bukan level).
 *     - Pembacaan pertama yang masuk area dihitung sebagai "enter".
 *  6. Cleanup: hentikan subscription di return effect (tidak ada kebocoran memori).
 *
 * PENTING: tidak ada console.log koordinat.
 */

import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { CAMPUS_CENTER } from '@/constants/campus';
import { distanceInMeters, isInsideCampus } from '@/services/geoService';
import { requestLocationPermission } from '@/services/locationService';

// ─── Tipe ─────────────────────────────────────────────────────────────────────

export type GeofenceStatus = 'unknown' | 'inside' | 'outside';

export interface GeofenceState {
  /** Status terkini: belum diketahui, di dalam, atau di luar area kampus */
  status: GeofenceStatus;
  /** Jarak ke pusat kampus dalam meter (null bila belum ada data) */
  distance: number | null;
  /** Pesan error bila izin ditolak atau terjadi kegagalan */
  error: string | null;
}

export interface UseCampusGeofenceOptions {
  /** Dipanggil tepat satu kali saat pengguna memasuki area kampus */
  onEnter?: () => void;
  /** Dipanggil tepat satu kali saat pengguna meninggalkan area kampus */
  onExit?: () => void;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useCampusGeofence(
  options: UseCampusGeofenceOptions = {}
): GeofenceState {
  const [state, setState] = useState<GeofenceState>({
    status: 'unknown',
    distance: null,
    error: null,
  });

  // Simpan status terakhir di ref agar closure callback tidak basi
  const prevStatusRef = useRef<GeofenceStatus>('unknown');

  // Simpan callback di ref sehingga tidak perlu di-dependency array
  const onEnterRef = useRef(options.onEnter);
  const onExitRef = useRef(options.onExit);
  useEffect(() => {
    onEnterRef.current = options.onEnter;
    onExitRef.current = options.onExit;
  });

  // Hanya memantau GPS saat layar ini fokus. Tanpa ini, layar yang tertutup layar lain
  // (misalnya Lokasi saat Peta dibuka) tetap memantau GPS di belakang.
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    // Layar tidak fokus: jangan memantau GPS.
    if (!focused) return;

    // Referensi subscription agar bisa di-remove di cleanup
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;

    async function startWatching() {
      // 1. Minta izin
      const permission = await requestLocationPermission();
      if (cancelled) return;

      if (permission !== 'granted') {
        setState({
          status: 'unknown',
          distance: null,
          error:
            permission === 'blocked'
              ? 'Izin lokasi diblokir. Buka Pengaturan untuk mengaktifkan akses lokasi.'
              : 'Izin lokasi diperlukan untuk memantau area kampus.',
        });
        return;
      }

      // 2. Mulai watch posisi
      try {
        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: 20, // hanya update bila pindah ≥ 20 m
          },
          (locationResult: Location.LocationObject) => {
            if (cancelled) return;

            const { latitude, longitude } = locationResult.coords;
            const dist = distanceInMeters({ latitude, longitude }, CAMPUS_CENTER);
            const inside = isInsideCampus(latitude, longitude);
            const nextStatus: GeofenceStatus = inside ? 'inside' : 'outside';

            // 3. Update state
            setState({ status: nextStatus, distance: dist, error: null });

            // 4. Trigger callback hanya saat terjadi perubahan status
            const prev = prevStatusRef.current;
            if (nextStatus !== prev) {
              prevStatusRef.current = nextStatus;
              if (nextStatus === 'inside') {
                onEnterRef.current?.();
              } else {
                // 'outside': panggil onExit hanya bila sebelumnya sudah 'inside'
                // (bukan dari 'unknown' — hindari false onExit saat pertama kali di luar)
                if (prev === 'inside') {
                  onExitRef.current?.();
                }
              }
            }
          }
        );

        // Bila layar sudah ditutup saat izin atau GPS masih diproses, lepas langsung.
        if (cancelled) {
          subscription.remove();
        }
      } catch (err: unknown) {
        if (cancelled) return;
        const msg =
          err instanceof Error ? err.message : 'Gagal memulai pemantauan lokasi.';
        setState((prev) => ({ ...prev, error: msg }));
      }
    }

    startWatching();

    // 5. Cleanup: lepas subscription saat unmount
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [focused]); // dipasang saat layar fokus, dilepas saat tidak fokus

  return state;
}