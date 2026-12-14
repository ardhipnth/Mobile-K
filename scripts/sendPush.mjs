/**
 * sendPush.mjs — Skrip pengirim push notification KampusMarket (tanpa dependency)
 *
 * Pemakaian:
 *   node scripts/sendPush.mjs <token> "<judul>" "<isi>" [screen]
 *
 * Contoh:
 *   node scripts/sendPush.mjs "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]" "Barang Baru" "Ada laptop bekas murah!" wishlist
 */

const EXPO_SEND_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_RECEIPTS_URL = 'https://exp.host/--/api/v2/push/getReceipts';
const ALLOWED_SCREENS = ['wishlist', 'peta', 'lokasi', 'notifikasi'];
const RECEIPT_WAIT_MS = 8000;

const ERROR_EXPLANATIONS_ID = {
  DeviceNotRegistered:
    'Perangkat tidak lagi terdaftar (token kedaluwarsa, aplikasi dihapus, atau token tidak valid). Hapus atau perbarui token perangkat.',
  InvalidCredentials:
    'Kredensial push (FCM/APNs) pada proyek Expo tidak valid atau belum dikonfigurasi dengan benar.',
  MessageTooBig:
    'Ukuran isi notifikasi melebihi batas maksimum yang diizinkan oleh layanan push (maksimal 4 KB).',
  MessageRateExceeded:
    'Pengiriman notifikasi terlalu cepat dan melebihi batas frekuensi ke perangkat ini. Coba lagi beberapa saat.',
  MismatchSenderId:
    'Sender ID Firebase (FCM) pada aplikasi tidak cocok dengan kredensial proyek yang terdaftar di Expo.',
  ExpoError:
    'Terjadi kesalahan internal pada layanan Expo Push Notification.',
};

function maskToken(token) {
  if (typeof token !== 'string' || token.length === 0) {
    return '***';
  }

  const openIdx = token.indexOf('[');
  const hasClosing = token.endsWith(']');
  const closeIdx = hasClosing ? token.length - 1 : token.length;

  if (openIdx !== -1 && closeIdx > openIdx + 1) {
    const prefix = token.slice(0, openIdx + 1);
    const inner = token.slice(openIdx + 1, closeIdx);
    const suffix = hasClosing ? ']' : '';

    if (inner.length <= 6) {
      return `${prefix}${inner.slice(0, 1)}***${suffix}`;
    }

    return `${prefix}${inner.slice(0, 4)}***${inner.slice(-4)}${suffix}`;
  }

  if (token.length <= 8) {
    return '***';
  }

  return `${token.slice(0, 4)}***${token.slice(-4)}`;
}

function sanitizeOutput(text) {
  if (typeof text !== 'string') {
    return String(text ?? '');
  }

  return text.replace(
    /(ExponentPushToken|ExpoPushToken)\[[^\]]*\]/g,
    (matchedToken) => maskToken(matchedToken)
  );
}

function getErrorExplanation(errorCode) {
  if (!errorCode || typeof errorCode !== 'string') {
    return 'Terjadi kesalahan saat mengirim atau meneruskan notifikasi ke perangkat.';
  }

  return (
    ERROR_EXPLANATIONS_ID[errorCode] ??
    `Terjadi kesalahan dengan kode "${sanitizeOutput(errorCode)}" dari layanan push.`
  );
}

function printUsage() {
  console.error(
    'Pemakaian: node scripts/sendPush.mjs <token> "<judul>" "<isi>" [screen]'
  );
  console.error(
    `Nilai screen yang diizinkan (opsional): ${ALLOWED_SCREENS.join(', ')}`
  );
}

function failValidation(message) {
  console.error(`Validasi gagal: ${message}`);
  printUsage();
  process.exit(1);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const rawText = await response.text();
  let parsed = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  return { response, parsed, rawText };
}

function printApiErrors(errors) {
  for (const err of errors) {
    const code = err?.code ? `[${sanitizeOutput(err.code)}] ` : '';
    const message = sanitizeOutput(err?.message ?? 'Kesalahan tidak diketahui.');
    console.error(`- ${code}${message}`);
  }
}

async function main() {
  if (typeof fetch !== 'function') {
    console.error(
      'Lingkungan Node.js ini tidak mendukung fetch bawaan. Gunakan Node.js versi 18 atau lebih baru.'
    );
    process.exit(1);
  }

  const args = process.argv.slice(2);

  if (args.length < 3) {
    failValidation('Argumen kurang. Wajib mengisi <token>, "<judul>", dan "<isi>".');
  }

  if (args.length > 4) {
    failValidation(
      'Terlalu banyak argumen. Pastikan judul dan isi dibungkus tanda kutip jika mengandung spasi.'
    );
  }

  const [token, title, body, screen] = args;

  if (
    !token ||
    (!token.startsWith('ExponentPushToken[') &&
      !token.startsWith('ExpoPushToken['))
  ) {
    failValidation(
      'Token tidak valid. Token harus diawali "ExponentPushToken[" atau "ExpoPushToken[".'
    );
  }

  if (!token.endsWith(']') || token.indexOf('[') + 1 >= token.length - 1) {
    failValidation(
      'Format token tidak lengkap. Token harus diakhiri "]" dengan isi token yang valid.'
    );
  }

  if (!title || title.trim().length === 0) {
    failValidation('Judul notifikasi tidak boleh kosong.');
  }

  if (!body || body.trim().length === 0) {
    failValidation('Isi notifikasi tidak boleh kosong.');
  }

  if (screen !== undefined && !ALLOWED_SCREENS.includes(screen)) {
    failValidation(
      `Nilai screen "${screen}" tidak valid. Pilihan yang diizinkan: ${ALLOWED_SCREENS.join(', ')}.`
    );
  }

  const maskedToken = maskToken(token);
  const payload = {
    to: token,
    title,
    body,
    sound: 'default',
    channelId: 'default',
    ...(screen !== undefined ? { data: { screen } } : {}),
  };

  console.log(`Mengirim push notification ke token ${maskedToken}...`);
  if (screen !== undefined) {
    console.log(`Target screen: ${screen}`);
  }

  let sendResult;
  try {
    sendResult = await postJson(EXPO_SEND_URL, payload);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(
      `Gagal menghubungi layanan Expo Push (${sanitizeOutput(msg)}).`
    );
    process.exit(1);
  }

  const { response: sendResponse, parsed: sendJson, rawText: sendRaw } =
    sendResult;

  if (!sendResponse.ok) {
    console.error(
      `Pengiriman gagal (HTTP ${sendResponse.status} ${sendResponse.statusText}).`
    );
    if (Array.isArray(sendJson?.errors) && sendJson.errors.length > 0) {
      printApiErrors(sendJson.errors);
    } else if (sendRaw) {
      console.error(`Detail respons: ${sanitizeOutput(sendRaw)}`);
    }
    process.exit(1);
  }

  if (Array.isArray(sendJson?.errors) && sendJson.errors.length > 0) {
    console.error('Pengiriman gagal dengan error dari API Expo:');
    printApiErrors(sendJson.errors);
    process.exit(1);
  }

  const ticket = Array.isArray(sendJson?.data) ? sendJson.data[0] : sendJson?.data;

  if (!ticket || typeof ticket !== 'object') {
    console.error(
      `Respons tiket dari Expo tidak sesuai format: ${sanitizeOutput(sendRaw)}`
    );
    process.exit(1);
  }

  if (ticket.status === 'error') {
    const errorCode = ticket.details?.error;
    console.error(`Pengiriman gagal untuk token ${maskedToken}.`);
    console.error(`Status tiket: ${ticket.status}`);
    if (ticket.message) {
      console.error(`Pesan: ${sanitizeOutput(ticket.message)}`);
    }
    if (ticket.details) {
      console.error(
        `Detail error: ${sanitizeOutput(JSON.stringify(ticket.details))}`
      );
    }
    console.error(`Penjelasan: ${getErrorExplanation(errorCode)}`);
    process.exit(1);
  }

  if (ticket.status !== 'ok' || !ticket.id) {
    console.error(
      `Tiket berstatus tidak dikenal (${sanitizeOutput(JSON.stringify(ticket))}).`
    );
    process.exit(1);
  }

  console.log(`Tiket berhasil dibuat (status: ${ticket.status}, id: ${ticket.id}).`);
  console.log('Menunggu 8 detik sebelum memeriksa receipt pengiriman...');

  await sleep(RECEIPT_WAIT_MS);

  let receiptResult;
  try {
    receiptResult = await postJson(EXPO_RECEIPTS_URL, { ids: [ticket.id] });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(
      `Gagal memeriksa receipt pengiriman (${sanitizeOutput(msg)}).`
    );
    process.exit(1);
  }

  const {
    response: receiptResponse,
    parsed: receiptJson,
    rawText: receiptRaw,
  } = receiptResult;

  if (!receiptResponse.ok) {
    console.error(
      `Pemeriksaan receipt gagal (HTTP ${receiptResponse.status} ${receiptResponse.statusText}).`
    );
    if (Array.isArray(receiptJson?.errors) && receiptJson.errors.length > 0) {
      printApiErrors(receiptJson.errors);
    } else if (receiptRaw) {
      console.error(`Detail respons: ${sanitizeOutput(receiptRaw)}`);
    }
    process.exit(1);
  }

  if (Array.isArray(receiptJson?.errors) && receiptJson.errors.length > 0) {
    console.error('Pemeriksaan receipt gagal dengan error dari API Expo:');
    printApiErrors(receiptJson.errors);
    process.exit(1);
  }

  const receipt = receiptJson?.data?.[ticket.id];

  if (!receipt) {
    console.log(
      `Receipt untuk tiket ${ticket.id} belum tersedia di server Expo (pengiriman mungkin masih diproses oleh FCM/APNs).`
    );
    return;
  }

  if (receipt.status === 'ok') {
    console.log(
      `Receipt berhasil: notifikasi telah diteruskan ke layanan push perangkat (status: ${receipt.status}).`
    );
    return;
  }

  const receiptErrorCode = receipt.details?.error;
  console.error(`Receipt gagal untuk token ${maskedToken}.`);
  console.error(`Status receipt: ${receipt.status ?? 'error'}`);
  if (receipt.message) {
    console.error(`Pesan: ${sanitizeOutput(receipt.message)}`);
  }
  if (receipt.details) {
    console.error(
      `Detail error: ${sanitizeOutput(JSON.stringify(receipt.details))}`
    );
  }
  console.error(`Penjelasan: ${getErrorExplanation(receiptErrorCode)}`);
  process.exit(1);
}

main().catch((err) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error(`Terjadi kesalahan tak terduga: ${sanitizeOutput(msg)}`);
  process.exit(1);
});
