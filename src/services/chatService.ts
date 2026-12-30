import type { RealtimeChannel } from '@supabase/supabase-js';

import type { Product } from '@/types/product';
import { getSupabaseClient } from '@/services/supabaseClient';

const CONVERSATIONS_TABLE = 'chat_conversations';
const MESSAGES_TABLE = 'chat_messages';
const CHAT_MEDIA_BUCKET = 'chat-media';
const SIGNED_URL_TTL_SECONDS = 60 * 60;
const MAX_CHAT_IMAGE_BYTES = 5 * 1024 * 1024;

export type ChatMessageKind = 'text' | 'image' | 'location';

export interface ChatMessage {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  kind: ChatMessageKind;
  attachmentPath?: string;
  imageUrl?: string;
  latitude?: number;
  longitude?: number;
}

export interface ChatConversation {
  id: string;
  productId: string;
  productTitle: string;
  productImageUrl: string;
  meetupLocation: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  updatedAt: string;
  messages: ChatMessage[];
  lastMessage?: ChatMessage;
}

export interface ChatSendResult {
  message: ChatMessage;
  notificationError?: string;
}

export interface ChatLocation {
  latitude: number;
  longitude: number;
}

interface ChatConversationRow {
  id: string;
  product_id: string;
  product_title: string;
  product_image_url: string;
  meetup_location: string;
  buyer_id: string;
  buyer_name: string;
  seller_id: string;
  seller_name: string;
  updated_at: string;
  last_message_body: string | null;
  last_message_kind: ChatMessageKind | null;
  last_message_sender_id: string | null;
  last_message_created_at: string | null;
  last_message_attachment_path: string | null;
  last_message_latitude: number | null;
  last_message_longitude: number | null;
}

interface ChatMessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  kind: ChatMessageKind;
  attachment_path: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

const conversationFields =
  'id,product_id,product_title,product_image_url,meetup_location,buyer_id,buyer_name,seller_id,seller_name,updated_at,last_message_body,last_message_kind,last_message_sender_id,last_message_created_at,last_message_attachment_path,last_message_latitude,last_message_longitude';

function assertUuid(value: string, label: string): void {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw new Error(`${label} tidak valid.`);
  }
}

function throwIfError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

function mapMessage(row: ChatMessageRow, imageUrl?: string): ChatMessage {
  return {
    id: row.id,
    senderId: row.sender_id,
    body: row.body,
    createdAt: row.created_at,
    kind: row.kind,
    attachmentPath: row.attachment_path ?? undefined,
    imageUrl,
    latitude: row.latitude ?? undefined,
    longitude: row.longitude ?? undefined,
  };
}

function mapConversationRow(
  row: ChatConversationRow,
  messages: ChatMessage[] = [],
): ChatConversation {
  const lastMessage =
    row.last_message_kind && row.last_message_created_at
      ? {
          id: '',
          senderId: row.last_message_sender_id ?? '',
          body: row.last_message_body ?? '',
          createdAt: row.last_message_created_at,
          kind: row.last_message_kind,
          attachmentPath: row.last_message_attachment_path ?? undefined,
          latitude: row.last_message_latitude ?? undefined,
          longitude: row.last_message_longitude ?? undefined,
        }
      : undefined;

  return {
    id: row.id,
    productId: row.product_id,
    productTitle: row.product_title,
    productImageUrl: row.product_image_url,
    meetupLocation: row.meetup_location,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    updatedAt: row.updated_at,
    messages,
    lastMessage,
  };
}

async function signMessageImages(rows: ChatMessageRow[]): Promise<ChatMessage[]> {
  const client = getSupabaseClient();
  const imagePaths = [...new Set(
    rows.flatMap((row) => (row.attachment_path ? [row.attachment_path] : [])),
  )];
  const signedUrls = new Map<string, string>();

  if (imagePaths.length > 0) {
    const { data, error } = await client.storage
      .from(CHAT_MEDIA_BUCKET)
      .createSignedUrls(imagePaths, SIGNED_URL_TTL_SECONDS);
    throwIfError(error);
    data?.forEach((item) => {
      if (item.path && item.signedUrl) signedUrls.set(item.path, item.signedUrl);
    });
  }

  return rows.map((row) => {
    const imageUrl = row.attachment_path
      ? signedUrls.get(row.attachment_path)
      : undefined;
    if (row.kind === 'image' && !imageUrl) {
      throw new Error('Foto chat tidak dapat dimuat. Coba muat ulang percakapan.');
    }
    return mapMessage(row, imageUrl);
  });
}

async function notifyRecipient(messageId: string): Promise<string | undefined> {
  try {
    const { error } = await getSupabaseClient().functions.invoke(
      'chat-message-push',
      { body: { messageId } },
    );
    return error
      ? 'Pesan terkirim, tetapi push notification belum berhasil diproses.'
      : undefined;
  } catch {
    return 'Pesan terkirim, tetapi push notification belum berhasil diproses.';
  }
}

export async function startConversation(
  user: { id: string; name: string },
  product: Product,
): Promise<ChatConversation> {
  assertUuid(user.id, 'ID akun');
  const sellerId = product.sellerId;
  if (!sellerId) {
    throw new Error('Listing ini belum memiliki ID akun penjual untuk chat.');
  }
  assertUuid(sellerId, 'ID penjual');
  if (sellerId === user.id) {
    throw new Error('Kamu tidak bisa mengirim pesan ke listing milik sendiri.');
  }

  const client = getSupabaseClient();
  const lookup = await client
    .from(CONVERSATIONS_TABLE)
    .select('id')
    .eq('product_id', product.id)
    .eq('buyer_id', user.id)
    .eq('seller_id', sellerId)
    .maybeSingle();
  throwIfError(lookup.error);

  if (lookup.data) {
    return getUserConversation(user.id, lookup.data.id);
  }

  const created = await client
    .from(CONVERSATIONS_TABLE)
    .insert({
      product_id: product.id,
      product_title: product.title,
      product_image_url: product.imageUrl,
      meetup_location: product.location,
      buyer_id: user.id,
      buyer_name: user.name,
      seller_id: sellerId,
      seller_name: product.sellerName,
    })
    .select(conversationFields)
    .single();

  if (created.error?.code === '23505') {
    const raced = await client
      .from(CONVERSATIONS_TABLE)
      .select('id')
      .eq('product_id', product.id)
      .eq('buyer_id', user.id)
      .eq('seller_id', sellerId)
      .single();
    throwIfError(raced.error);
    if (!raced.data) {
      throw new Error('Percakapan tidak ditemukan setelah dibuat.');
    }
    return getUserConversation(user.id, raced.data.id);
  }
  throwIfError(created.error);
  return mapConversationRow(created.data as ChatConversationRow);
}

export async function getUserConversations(
  userId: string,
): Promise<ChatConversation[]> {
  assertUuid(userId, 'ID akun');
  const { data, error } = await getSupabaseClient()
    .from(CONVERSATIONS_TABLE)
    .select(conversationFields)
    .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
    .order('updated_at', { ascending: false });
  throwIfError(error);
  return ((data ?? []) as ChatConversationRow[]).map((row) =>
    mapConversationRow(row),
  );
}

export async function getUserConversation(
  userId: string,
  conversationId: string,
): Promise<ChatConversation> {
  assertUuid(userId, 'ID akun');
  assertUuid(conversationId, 'ID percakapan');
  const client = getSupabaseClient();
  const { data: conversation, error: conversationError } = await client
    .from(CONVERSATIONS_TABLE)
    .select(conversationFields)
    .eq('id', conversationId)
    .maybeSingle();
  throwIfError(conversationError);
  if (
    !conversation ||
    (conversation.buyer_id !== userId && conversation.seller_id !== userId)
  ) {
    throw new Error('Percakapan tidak ditemukan untuk akun ini.');
  }

  const { data: rows, error: messagesError } = await client
    .from(MESSAGES_TABLE)
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  throwIfError(messagesError);
  const messages = await signMessageImages((rows ?? []) as ChatMessageRow[]);
  return mapConversationRow(conversation as ChatConversationRow, messages);
}

export async function sendChatMessage(
  userId: string,
  conversationId: string,
  body: string,
  kind: 'text' | 'location' = 'text',
  location?: ChatLocation,
): Promise<ChatSendResult> {
  assertUuid(userId, 'ID akun');
  assertUuid(conversationId, 'ID percakapan');
  const trimmedBody = body.trim();
  if (!trimmedBody) throw new Error('Pesan tidak boleh kosong.');
  if ((kind === 'location') !== Boolean(location)) {
    throw new Error('Pesan lokasi harus menyertakan koordinat GPS yang valid.');
  }
  if (
    location &&
    (!Number.isFinite(location.latitude) ||
      !Number.isFinite(location.longitude) ||
      Math.abs(location.latitude) > 90 ||
      Math.abs(location.longitude) > 180)
  ) {
    throw new Error('Koordinat lokasi tidak valid.');
  }

  const { data, error } = await getSupabaseClient()
    .from(MESSAGES_TABLE)
    .insert({
      conversation_id: conversationId,
      sender_id: userId,
      body: trimmedBody,
      kind,
      latitude: location?.latitude ?? null,
      longitude: location?.longitude ?? null,
    })
    .select('*')
    .single();
  throwIfError(error);

  const row = data as ChatMessageRow;
  const message = mapMessage(row);
  const notificationError = await notifyRecipient(message.id);
  return { message, notificationError };
}

function base64ToBytes(value: string): Uint8Array {
  const alphabet =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const normalized = value.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes = new Uint8Array(Math.floor((normalized.length * 3) / 4));
  let offset = 0;

  for (let index = 0; index < normalized.length; index += 4) {
    const first = alphabet.indexOf(normalized[index]);
    const second = alphabet.indexOf(normalized[index + 1]);
    const third = alphabet.indexOf(normalized[index + 2] ?? '');
    const fourth = alphabet.indexOf(normalized[index + 3] ?? '');
    if (first < 0 || second < 0) continue;
    bytes[offset++] = (first << 2) | (second >> 4);
    if (third >= 0) bytes[offset++] = ((second & 15) << 4) | (third >> 2);
    if (fourth >= 0 && third >= 0) {
      bytes[offset++] = ((third & 3) << 6) | fourth;
    }
  }
  return bytes.subarray(0, offset);
}

export async function sendChatImage(
  userId: string,
  conversationId: string,
  base64: string,
  mimeType: string,
  caption = '',
): Promise<ChatSendResult> {
  assertUuid(userId, 'ID akun');
  assertUuid(conversationId, 'ID percakapan');
  const supportedTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
  ]);
  if (!supportedTypes.has(mimeType)) {
    throw new Error(
      'Format foto tidak didukung. Pilih foto JPEG, PNG, WebP, atau HEIC.',
    );
  }

  const bytes = base64ToBytes(base64);
  if (bytes.length === 0 || bytes.length > MAX_CHAT_IMAGE_BYTES) {
    throw new Error('Foto harus berukuran maksimal 5 MB.');
  }

  const extension = mimeType.split('/')[1];
  const path = `${conversationId}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}.${extension}`;
  const client = getSupabaseClient();
  const { error: uploadError } = await client.storage
    .from(CHAT_MEDIA_BUCKET)
    .upload(path, bytes, { contentType: mimeType, upsert: false });
  throwIfError(uploadError);

  const signed = await client.storage
    .from(CHAT_MEDIA_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  if (signed.error || !signed.data?.signedUrl) {
    const { error: cleanupError } = await client.storage
      .from(CHAT_MEDIA_BUCKET)
      .remove([path]);
    if (cleanupError) {
      throw new Error(
        `Tautan foto gagal dibuat dan file sementara gagal dibersihkan: ${signed.error?.message ?? 'URL tidak tersedia.'}`,
      );
    }
    throw new Error(signed.error?.message ?? 'Tautan foto tidak dapat dibuat.');
  }

  const { data, error } = await client
    .from(MESSAGES_TABLE)
    .insert({
      conversation_id: conversationId,
      sender_id: userId,
      body: caption.trim(),
      kind: 'image',
      attachment_path: path,
    })
    .select('*')
    .single();

  if (error) {
    const { error: cleanupError } = await client.storage
      .from(CHAT_MEDIA_BUCKET)
      .remove([path]);
    if (cleanupError) {
      throw new Error(
        `Foto gagal dikirim dan file sementara gagal dibersihkan: ${error.message}`,
      );
    }
    throw new Error(error.message);
  }

  const message = mapMessage(data as ChatMessageRow, signed.data.signedUrl);
  const notificationError = await notifyRecipient(message.id);
  return { message, notificationError };
}

export function subscribeToConversation(
  conversationId: string,
  onChange: () => void,
  onError?: () => void,
): () => void {
  assertUuid(conversationId, 'ID percakapan');
  const client = getSupabaseClient();
  const channel: RealtimeChannel = client
    .channel(`chat-thread:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: MESSAGES_TABLE,
        filter: `conversation_id=eq.${conversationId}`,
      },
      onChange,
    )
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onError?.();
    });

  return () => {
    void client.removeChannel(channel);
  };
}

export function subscribeToUserConversations(
  userId: string,
  onChange: () => void,
  onError?: () => void,
): () => void {
  assertUuid(userId, 'ID akun');
  const client = getSupabaseClient();
  const changeHandler = (channel: RealtimeChannel) =>
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: CONVERSATIONS_TABLE,
        filter: `buyer_id=eq.${userId}`,
      },
      onChange,
    );
  const channel = changeHandler(client.channel(`chat-inbox-buyer:${userId}`))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: CONVERSATIONS_TABLE,
        filter: `seller_id=eq.${userId}`,
      },
      onChange,
    )
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onError?.();
    });

  return () => {
    void client.removeChannel(channel);
  };
}
