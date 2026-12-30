import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface MessagePayload {
  messageId?: string;
}

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
}

interface ChatConversation {
  buyer_id: string;
  seller_id: string;
}

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const authorization = request.headers.get('Authorization');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!authorization || !supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Server configuration is incomplete.' }, 500);
  }

  let payload: MessagePayload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }
  if (
    typeof payload.messageId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      payload.messageId,
    )
  ) {
    return jsonResponse({ error: 'Invalid message ID.' }, 400);
  }

  const bearer = authorization.replace(/^Bearer\s+/i, '');
  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${bearer}` } },
  });
  const { data: authData, error: authError } = await userClient.auth.getUser(
    bearer,
  );
  if (authError || !authData.user) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: messageData, error: messageError } = await admin
    .from('chat_messages')
    .select('id,conversation_id,sender_id')
    .eq('id', payload.messageId)
    .maybeSingle();
  if (messageError) {
    return jsonResponse({ error: 'Unable to load chat message.' }, 500);
  }
  const message = messageData as ChatMessage | null;
  if (!message || message.sender_id !== authData.user.id) {
    return jsonResponse({ error: 'Message not found.' }, 404);
  }

  const { data: conversationData, error: conversationError } = await admin
    .from('chat_conversations')
    .select('buyer_id,seller_id')
    .eq('id', message.conversation_id)
    .maybeSingle();
  if (conversationError || !conversationData) {
    return jsonResponse({ error: 'Unable to load chat conversation.' }, 500);
  }
  const conversation = conversationData as ChatConversation;
  if (
    message.sender_id !== conversation.buyer_id &&
    message.sender_id !== conversation.seller_id
  ) {
    return jsonResponse({ error: 'Message sender is not a participant.' }, 403);
  }
  const recipientId =
    message.sender_id === conversation.buyer_id
      ? conversation.seller_id
      : conversation.buyer_id;
  const { data: pushTokens, error: tokenError } = await admin
    .from('push_tokens')
    .select('token')
    .eq('user_id', recipientId);
  if (tokenError) {
    return jsonResponse({ error: 'Unable to load notification devices.' }, 500);
  }

  const notifications = (pushTokens ?? []).map(({ token }) => ({
    to: token,
    title: 'Pesan baru di KampusMarket',
    body: 'Anda menerima pesan baru. Buka aplikasi untuk membalas.',
    sound: 'default',
    priority: 'high',
    channelId: 'messages',
    data: {
      screen: 'chat',
      conversationId: message.conversation_id,
    },
  }));

  if (notifications.length === 0) {
    return jsonResponse({ sent: 0 });
  }

  const tickets: Array<{ token: string; ticket: Record<string, unknown> }> = [];
  for (let offset = 0; offset < notifications.length; offset += 100) {
    const batch = notifications.slice(offset, offset + 100);
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Accept-Encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    };
    const expoAccessToken = Deno.env.get('EXPO_ACCESS_TOKEN');
    if (expoAccessToken) headers.Authorization = `Bearer ${expoAccessToken}`;

    const pushResponse = await fetch(
      'https://exp.host/--/api/v2/push/send',
      { method: 'POST', headers, body: JSON.stringify(batch) },
    );
    if (!pushResponse.ok) {
      return jsonResponse({ error: 'Push provider rejected the request.' }, 502);
    }

    const pushResult = (await pushResponse.json()) as {
      data?: Array<Record<string, unknown>>;
    };
    pushResult.data?.forEach((ticket, index) => {
      const token = batch[index]?.to;
      if (token) tickets.push({ token, ticket });
    });
  }

  const expiredTokens = tickets
    .filter(
      ({ ticket }) =>
        ticket.status === 'error' &&
        typeof ticket.details === 'object' &&
        ticket.details !== null &&
        'error' in ticket.details &&
        ticket.details.error === 'DeviceNotRegistered',
    )
    .map(({ token }) => token);

  if (expiredTokens.length > 0) {
    await admin
      .from('push_tokens')
      .delete()
      .eq('user_id', recipientId)
      .in('token', expiredTokens);
  }

  return jsonResponse({ sent: tickets.filter(({ ticket }) => ticket.status === 'ok').length });
});
