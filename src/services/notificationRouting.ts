/**
 * notificationRouting.ts — Pemetaan dan validasi rute tujuan notifikasi KampusMarket
 *
 * Fungsi murni tanpa efek samping untuk memetakan payload notifikasi ke rute
 * aplikasi yang valid dan aman.
 *
 * PENTING:
 *  - Isi payload dari server dianggap TIDAK tepercaya.
 *  - Jangan pernah menavigasi ke path yang berasal langsung dari payload.
 *  - Jangan mencetak isi payload atau data sensitif ke console.
 */

export const SCREEN_ROUTES = {
  wishlist: '/wishlist',
  peta: '/peta',
  lokasi: '/lokasi',
  notifikasi: '/notifikasi',
} as const;

export type NotificationScreenName = keyof typeof SCREEN_ROUTES;
export type NotificationRoute =
  | (typeof SCREEN_ROUTES)[NotificationScreenName]
  | `/chat/${string}`;

/**
 * Mengambil rute tujuan yang valid dari payload `data` notifikasi.
 *
 * Mengembalikan rute dari `SCREEN_ROUTES` hanya apabila `data` adalah objek
 * non-null dengan properti `screen` bertipe string yang terdaftar sebagai
 * own-property di `SCREEN_ROUTES`. Selain itu mengembalikan `null`.
 */
export function getRouteFromData(data: unknown): NotificationRoute | null {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return null;
  }

  const record = data as Record<string, unknown>;
  const screen = record.screen;

  if (typeof screen !== 'string') {
    return null;
  }

  if (
    screen === 'chat' &&
    typeof record.conversationId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      record.conversationId,
    )
  ) {
    return `/chat/${record.conversationId}`;
  }

  if (!Object.prototype.hasOwnProperty.call(SCREEN_ROUTES, screen)) {
    return null;
  }

  return SCREEN_ROUTES[screen as NotificationScreenName];
}
