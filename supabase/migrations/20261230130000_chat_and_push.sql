create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  product_title text not null,
  product_image_url text not null default '',
  meetup_location text not null default '',
  buyer_id uuid not null references auth.users(id) on delete cascade,
  buyer_name text not null,
  seller_id uuid not null references auth.users(id) on delete cascade,
  seller_name text not null,
  updated_at timestamptz not null default now(),
  last_message_body text,
  last_message_kind text check (
    last_message_kind in ('text', 'image', 'location')
  ),
  last_message_sender_id uuid references auth.users(id) on delete set null,
  last_message_created_at timestamptz,
  last_message_attachment_path text,
  last_message_latitude double precision,
  last_message_longitude double precision,
  constraint chat_conversations_distinct_members check (buyer_id <> seller_id),
  constraint chat_conversations_product_membership
    unique (product_id, buyer_id, seller_id)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null
    references public.chat_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null default '',
  kind text not null check (kind in ('text', 'image', 'location')),
  attachment_path text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  constraint chat_messages_content check (
    (kind = 'text' and length(trim(body)) between 1 and 500
      and attachment_path is null
      and latitude is null and longitude is null)
    or (kind = 'location' and length(trim(body)) between 1 and 300
      and attachment_path is null
      and latitude is not null and longitude is not null)
    or (kind = 'image' and length(body) <= 500
      and attachment_path is not null
      and latitude is null and longitude is null)
  ),
  constraint chat_messages_location_coordinates check (
    (latitude is null and longitude is null)
    or (
      latitude is not null
      and longitude is not null
      and latitude between -90 and 90
      and longitude between -180 and 180
    )
  )
);

create index if not exists chat_conversations_buyer_updated_idx
  on public.chat_conversations (buyer_id, updated_at desc);
create index if not exists chat_conversations_seller_updated_idx
  on public.chat_conversations (seller_id, updated_at desc);
create index if not exists chat_messages_conversation_created_idx
  on public.chat_messages (conversation_id, created_at);

alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
grant select, insert on public.chat_conversations to authenticated;
grant select, insert on public.chat_messages to authenticated;

drop policy if exists "chat participants can read conversations"
  on public.chat_conversations;
create policy "chat participants can read conversations"
  on public.chat_conversations for select to authenticated
  using (auth.uid() in (buyer_id, seller_id));

drop policy if exists "buyers can start product conversations"
  on public.chat_conversations;
create policy "buyers can start product conversations"
  on public.chat_conversations for insert to authenticated
  with check (
    buyer_id = auth.uid()
    and buyer_id <> seller_id
    and exists (
      select 1
      from public.products as product
      where product.id::text = chat_conversations.product_id
        and product.seller_id::text = chat_conversations.seller_id::text
    )
  );

drop policy if exists "chat participants can read messages"
  on public.chat_messages;
create policy "chat participants can read messages"
  on public.chat_messages for select to authenticated
  using (
    exists (
      select 1
      from public.chat_conversations as conversation
      where conversation.id = chat_messages.conversation_id
        and auth.uid() in (conversation.buyer_id, conversation.seller_id)
    )
  );

drop policy if exists "participants can send chat messages"
  on public.chat_messages;
create policy "participants can send chat messages"
  on public.chat_messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1
      from public.chat_conversations as conversation
      where conversation.id = chat_messages.conversation_id
        and auth.uid() in (conversation.buyer_id, conversation.seller_id)
    )
    and (
      kind <> 'image'
      or split_part(attachment_path, '/', 1) = conversation_id::text
    )
  );

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null,
  platform text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now(),
  unique (user_id, token)
);

alter table public.push_tokens enable row level security;
grant select, insert, update, delete on public.push_tokens to authenticated;

drop policy if exists "users manage their own push tokens"
  on public.push_tokens;
create policy "users manage their own push tokens"
  on public.push_tokens for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'chat-media',
  'chat-media',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "chat participants can read chat media"
  on storage.objects;
create policy "chat participants can read chat media"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-media'
    and exists (
      select 1
      from public.chat_conversations as conversation
      where conversation.id::text = (storage.foldername(name))[1]
        and auth.uid() in (conversation.buyer_id, conversation.seller_id)
    )
  );

drop policy if exists "chat participants can upload chat media"
  on storage.objects;
create policy "chat participants can upload chat media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-media'
    and exists (
      select 1
      from public.chat_conversations as conversation
      where conversation.id::text = (storage.foldername(name))[1]
        and auth.uid() in (conversation.buyer_id, conversation.seller_id)
    )
  );

drop policy if exists "chat participants can delete chat media"
  on storage.objects;
create policy "chat participants can delete chat media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'chat-media'
    and exists (
      select 1
      from public.chat_conversations as conversation
      where conversation.id::text = (storage.foldername(name))[1]
        and auth.uid() in (conversation.buyer_id, conversation.seller_id)
    )
  );

create or replace function public.update_chat_conversation_last_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.chat_conversations
  set updated_at = new.created_at,
      last_message_body = new.body,
      last_message_kind = new.kind,
      last_message_sender_id = new.sender_id,
      last_message_created_at = new.created_at,
      last_message_attachment_path = new.attachment_path,
      last_message_latitude = new.latitude,
      last_message_longitude = new.longitude
  where id = new.conversation_id;

  return new;
end;
$$;

drop trigger if exists update_chat_conversation_last_message
  on public.chat_messages;
create trigger update_chat_conversation_last_message
  after insert on public.chat_messages
  for each row execute function public.update_chat_conversation_last_message();

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'chat_messages'
    ) then
      execute 'alter publication supabase_realtime add table public.chat_messages';
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'chat_conversations'
    ) then
      execute 'alter publication supabase_realtime add table public.chat_conversations';
    end if;
  end if;
end;
$$;
