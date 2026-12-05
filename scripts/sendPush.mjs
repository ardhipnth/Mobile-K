/**
 * sendPush.mjs — Skrip pengirim Push Notification KampusMarket (sisi server/CLI)
 *
 * Menggunakan fetch bawaan Node.js (>= 18), tanpa dependency eksternal,
 * tanpa membaca .env, dan tanpa kunci rahasia.
 *
 * Pemakaian:
 *   node scripts/sendPush.mjs <token> "<judul>" "<isi>" [screen]
 *
 * Nilai [screen] opsional yang diizinkan:
 *   wishlist | peta | lokasi | notifikasi
 */

const EXPO_PUSH_SEND_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_PUSH_RECEIPTS_URL = 'https://exp.host/--/api/v2/push/getReceipts';
const RECEIPT_WAIT_MS = 8000;
const ALLOWED_SCREENS = ['wishlist', 'peta', 'lokasi', 'notifikasi'];

const RECEIPT_ERROR_EXPLANATIONS = {
  DeviceNotRegistered:
    'Perangkat tidak lagi terdaftar (aplikasi dihapus, diinstal ulang, atau token kedaluwarsa). Hapus token ini dari server.',
  InvalidCredentials:
    'Kredensial push (FCM/APNs) pada proyek Expo tidak valid atau belum dikonfigurasi.',
  MessageTooBig:
    'Ukuran muatan notifikasi melebihi batas maksimal 4096 byte.',
  MessageRateExceeded:
    'Terlalu banyak notifikasi dikirim ke perangkat ini dalam waktu singkat. Kurangi frekuensi pengiriman.',
  MismatchSenderId:
    'Sender ID FCM perangkat tidak cocok dengan konfigurasi kredensial proyek di Expo.',
};

/**
 * Menyamarkan token agar bagian tengah diganti "***" dan token utuh tidak tercetak ke console.
 */
function maskToken(rawToken) {
  if (typeof rawToken !== 'string' || rawToken.length <= 12) {
    return '***';
  }
  const openBracketIdx = rawToken.indexOf('[');
  if (openBracketIdx !== -1 && rawToken.length > openBracketIdx + 9) {
    const prefix = rawToken.slice(0, openBracketIdx + 5);
    const suffix = rawToken.slice(-5);
    return `${prefix}***${suffix}`;
  }
  return `${rawToken.slice(0, 6)}***${rawToken.slice(-4)}`;
}

/**
 * Menghapus kemunculan token utuh dari teks pesan/detail error sebelum dicetak.
 */
function sanitizeText(text, rawToken) {
  if (typeof text !== 'string') return text;
  if (!rawToken) return text;
  return text.split(rawToken).join(maskToken(rawToken));
}

function printUsage() {
  console.error(
    'Pemakaian: node scripts/sendPush.mjs <token> "<judul>" "<isi>" [screen]'
  );
  console.error(
    `Nilai [screen] opsional: ${ALLOWED_SCREENS.join(', ')}`
  );
}

function validateArgs(argv) {
  const args = argv.slice(2);
  if (args.length < 3 || args.length > 4) {
    console.error('Error: Jumlah argumen tidak valid.');
    printUsage();
    process.exit(1);
  }

  const [token, title, body, screen] = args;

  if (
    !token ||
    (!token.startsWith('ExponentPushToken[') &&
      !token.startsWith('ExpoPushToken['))
  ) {
    console.error(
      'Error: Format token tidak valid. Token harus diawali "ExponentPushToken[" atau "ExpoPushToken[".'
    );
    printUsage();
    process.exit(1);
  }

  if (!title || !title.trim()) {
    console.error('Error: Judul notifikasi tidak boleh kosong.');
    printUsage();
    process.exit(1);
  }

  if (!body || !body.trim()) {
    console.error('Error: Isi notifikasi tidak boleh kosong.');
    printUsage();
    process.exit(1);
  }

  if (screen !== undefined && !ALLOWED_SCREENS.includes(screen)) {
    console.error(
      `Error: Nilai screen "${screen}" tidak valid. Hanya boleh: ${ALLOWED_SCREENS.join(', ')}.`
    );
    printUsage();
    process.exit(1);
  }

  return { token, title: title.trim(), body: body.trim(), screen };
}

function explainErrorCode(code) {
  if (!code) return null;
  return (
    RECEIPT_ERROR_EXPLANATIONS[code] ??
    `Terjadi kegagalan pengiriman pada layanan push (kode: ${code}).`
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  if (typeof fetch !== 'function') {
    console.error(
      'Error: Skrip ini membutuhkan Node.js 18 atau lebih baru (fetch bawaan tidak tersedia).'
    );
    process.exit(1);
  }

  const { token, title, body, screen } = validateArgs(process.argv);
  const masked = maskToken(token);

  const payload = {
    to: token,
    title,
    body,
    sound: 'default',
    channelId: 'default',
    ...(screen ? { data: { screen } } : {}),
  };

  console.log(`Mengirim notifikasi ke ${masked}...`);

  let sendResponse;
  let sendJson;
  try {
    sendResponse = await fetch(EXPO_PUSH_SEND_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    sendJson = await sendResponse.json();
  } catch (err) {
    console.error(
      `Gagal menghubungi Expo Push API: ${err instanceof Error ? err.message : String(err)}`
    );
    process.exit(1);
  }

  if (!sendResponse.ok || (Array.isArray(sendJson?.errors) && sendJson.errors.length > 0)) {
    console.error(`Pengiriman gagal (HTTP ${sendResponse.status}).`);
    if (Array.isArray(sendJson?.errors)) {
      for (const item of sendJson.errors) {
        console.error(
          `- [${item.code ?? 'ERROR'}] ${sanitizeText(item.message ?? 'Tanpa pesan', token)}`
        );
      }
    } else if (sendJson) {
      console.error(
        `Detail: ${sanitizeText(JSON.stringify(sendJson), token)}`
      );
    }
    process.exit(1);
  }

  const ticket = Array.isArray(sendJson?.data) ? sendJson.data[0] : sendJson?.data;

  if (!ticket) {
    console.error('Pengiriman gagal: respons Expo tidak menyertakan data tiket.');
    process.exit(1);
  }

  if (ticket.status !== 'ok') {
    const errorCode = ticket.details?.error;
    console.error(`Pengiriman gagal untuk token ${masked}.`);
    console.error(
      `Pesan: ${sanitizeText(ticket.message ?? 'Tidak ada keterangan.', token)}`
    );
    if (ticket.details) {
      console.error(
        `Detail error: ${sanitizeText(JSON.stringify(ticket.details), token)}`
      );
    }
    const explanation = explainErrorCode(errorCode);
    if (explanation) {
      console.error(`Penjelasan: ${explanation}`);
    }
    process.exit(1);
  }

  console.log(`Berhasil diterima layanan Expo Push! (Token: ${masked})`);
  console.log(`ID Tiket: ${ticket.id}`);

  if (!ticket.id) {
    return;
  }

  console.log('Menunggu 8 detik sebelum memeriksa status pengiriman (receipt)...');
  await sleep(RECEIPT_WAIT_MS);

  let receiptResponse;
  let receiptJson;
  try {
    receiptResponse = await fetch(EXPO_PUSH_RECEIPTS_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ids: [ticket.id] }),
    });
    receiptJson = await receiptResponse.json();
  } catch (err) {
    console.error(
      `Gagal memeriksa receipt: ${err instanceof Error ? err.message : String(err)}`
    );
    process.exit(1);
  }

  if (!receiptResponse.ok || (Array.isArray(receiptJson?.errors) && receiptJson.errors.length > 0)) {
    console.error(`Gagal mengambil receipt (HTTP ${receiptResponse.status}).`);
    if (Array.isArray(receiptJson?.errors)) {
      for (const item of receiptJson.errors) {
        console.error(
          `- [${item.code ?? 'ERROR'}] ${sanitizeText(item.message ?? 'Tanpa pesan', token)}`
        );
      }
    }
    process.exit(1);
  }

  const receipt = receiptJson?.data?.[ticket.id];

  if (!receipt) {
    console.log(
      'Receipt belum tersedia (notifikasi masih diproses oleh layanan Expo/FCM/APNs).'
    );
    return;
  }

  if (receipt.status === 'ok') {
    console.log(
      `Status receipt: ok — Notifikasi berhasil diteruskan ke layanan push perangkat (token ${masked}).`
    );
    return;
  }

  const receiptErrorCode = receipt.details?.error;
  console.error(`Status receipt: error (token ${masked}).`);
  console.error(
    `Pesan: ${sanitizeText(receipt.message ?? 'Tidak ada keterangan.', token)}`
  );
  if (receipt.details) {
    console.error(
      `Detail error: ${sanitizeText(JSON.stringify(receipt.details), token)}`
    );
  }
  const receiptExplanation = explainErrorCode(receiptErrorCode);
  if (receiptExplanation) {
    console.error(`Penjelasan: ${receiptExplanation}`);
  }
  process.exit(1);
}

main();
