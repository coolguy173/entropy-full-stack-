-- entropy — full database schema for a fresh Supabase project.
-- Run this once in the SQL editor, then run supabase/seed.sql for the founding content.
-- Auth is handled by Supabase Auth; this script only creates app tables, rules and RPCs.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  name text not null check (char_length(name) between 1 and 40),
  city text check (char_length(city) <= 40),
  bio text check (char_length(bio) <= 280),
  interests text[] not null default '{}',
  band text not null default '16-17' check (band in ('13-15', '16-17')),
  created_at timestamptz not null default now(),
  headline text default '',
  age integer,
  hue integer default 84,
  skills text[] default '{}',
  education jsonb default '[]',
  achievements jsonb default '[]',
  extracurriculars text[] default '{}',
  fun_facts text[] default '{}',
  links jsonb default '[]',
  onboarded boolean default false,
  status text not null default 'offline',
  is_seed boolean default false,
  last_seen timestamptz default now(),
  projects jsonb default '[]',
  avatar_url text,
  is_mod boolean not null default false
);

-- ---------------------------------------------------------------- feed
create table public.posts (
  id bigint generated always as identity primary key,
  author uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 900),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  kind text default 'thought',
  image_url text,
  base_upvotes integer default 0
);
create index posts_created_at_idx on public.posts (created_at desc);

create table public.post_votes (
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  primary key (post_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id bigint references public.posts(id) on delete cascade,
  author_id uuid not null default auth.uid(),
  body text not null,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------- communities
create table public.communities (
  id text primary key,
  name text not null,
  slug text,
  blurb text default '',
  tags text[] default '{}',
  base_members integer default 0,
  created_at timestamptz default now()
);

create table public.community_members (
  community_id text not null references public.communities(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  primary key (community_id, user_id)
);

create table public.channels (
  id text primary key,
  community_id text references public.communities(id) on delete cascade,
  name text not null,
  position integer default 0
);

create table public.channel_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id text references public.channels(id) on delete cascade,
  author_id uuid not null default auth.uid(),
  body text not null,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------- messages
create table public.threads (
  id uuid primary key default gen_random_uuid(),
  type text default 'dm',
  name text,
  status text default 'inbox',
  created_by uuid,
  created_at timestamptz default now(),
  requested_by uuid
);

create table public.thread_members (
  thread_id uuid not null references public.threads(id) on delete cascade,
  user_id uuid not null,
  primary key (thread_id, user_id)
);

create table public.thread_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid references public.threads(id) on delete cascade,
  author_id uuid not null default auth.uid(),
  body text default '',
  image_url text,
  created_at timestamptz default now()
);

create table public.thread_reads (
  message_id uuid not null references public.thread_messages(id) on delete cascade,
  user_id uuid not null,
  primary key (message_id, user_id)
);

-- Enable realtime delivery for chat events when the Supabase publication exists.
do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array['thread_messages', 'thread_reads', 'threads'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = table_name
      ) then
        execute format('alter publication supabase_realtime add table public.%I', table_name);
      end if;
    end loop;
  end if;
end
$$;

-- ---------------------------------------------------------------- arena
create table public.debates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  framing text default '',
  tags text[] default '{}',
  status text default 'live',
  base_for integer default 0,
  base_against integer default 0,
  created_by uuid,
  created_at timestamptz default now()
);

create table public.debate_votes (
  debate_id uuid not null references public.debates(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  side text not null,
  primary key (debate_id, user_id)
);

create table public.arguments (
  id uuid primary key default gen_random_uuid(),
  debate_id uuid references public.debates(id) on delete cascade,
  author_id uuid not null default auth.uid(),
  side text not null,
  body text not null,
  base_votes integer default 0,
  created_at timestamptz default now()
);

create table public.argument_votes (
  argument_id uuid not null references public.arguments(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  primary key (argument_id, user_id)
);

-- ---------------------------------------------------------------- intros (discover)
create table public.intros (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null default auth.uid(),
  to_id uuid not null,
  note text default '',
  status text default 'pending',
  created_at timestamptz default now(),
  unique (from_id, to_id)
);

-- ---------------------------------------------------------------- helpers
create or replace function public.is_thread_member(tid uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from thread_members where thread_id = tid and user_id = auth.uid())
$$;

create or replace function public.is_mod()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select is_mod from profiles where id = auth.uid()), false)
$$;

-- A client can never promote itself: only SQL / service role can flip is_mod.
create or replace function public.protect_mod_flag()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then
      new.is_mod := false;
    else
      new.is_mod := old.is_mod;
    end if;
  end if;
  return new;
end
$$;

create trigger profiles_protect_mod
before insert or update on public.profiles
for each row execute function public.protect_mod_flag();

-- Username + password signup with no email step. Creates a confirmed auth user
-- with a synthetic non-deliverable address, its identity row and a profile.
create or replace function public.signup_username(uname text, pass text)
returns text language plpgsql security definer set search_path to 'public', 'auth', 'extensions' as $$
declare
  uid uuid := gen_random_uuid();
  u text := lower(trim(uname));
  em text;
begin
  if u !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'Username must be 3-20 characters: lowercase letters, numbers or underscores';
  end if;
  if length(pass) < 6 then
    raise exception 'Password must be at least 6 characters';
  end if;
  if exists (select 1 from public.profiles where lower(handle) = u) then
    raise exception 'That username is taken';
  end if;
  em := u || '@entropy.local';
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token, email_change, email_change_token_new,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', em,
    crypt(pass, gen_salt('bf')), now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('name', u),
    '', '', '', '', '', '', '', ''
  );
  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), uid,
    jsonb_build_object('sub', uid::text, 'email', em, 'email_verified', true),
    'email', em, now(), now(), now()
  );
  insert into public.profiles (id, handle, name, city, bio, band, hue, onboarded, status, is_seed)
  values (uid, u, u, '', '', '16-17', floor(random() * 360)::int, false, 'online', false);
  return em;
end
$$;

-- Creates (or reuses) a DM or group thread. DMs to strangers start as a request.
create or replace function public.start_thread(kind text, tname text, members uuid[])
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare
  me uuid := auth.uid();
  new_id uuid;
  m uuid;
  st text := 'inbox';
begin
  if me is null then raise exception 'not signed in'; end if;
  if kind = 'dm' and coalesce(array_length(members, 1), 0) = 1 then
    select t.id into new_id
    from threads t
    join thread_members a on a.thread_id = t.id and a.user_id = me
    join thread_members b on b.thread_id = t.id and b.user_id = members[1]
    where t.type = 'dm'
    limit 1;
    if new_id is not null then return new_id; end if;
    if not exists (
      select 1 from intros
      where status = 'accepted'
        and ((from_id = me and to_id = members[1]) or (from_id = members[1] and to_id = me))
    ) then
      st := 'request';
    end if;
  end if;
  insert into threads (type, name, status, created_by, requested_by)
  values (kind, tname, st, me, case when st = 'request' then me else null end)
  returning id into new_id;
  insert into thread_members (thread_id, user_id) values (new_id, me);
  foreach m in array members loop
    if m <> me then
      insert into thread_members (thread_id, user_id) values (new_id, m) on conflict do nothing;
    end if;
  end loop;
  return new_id;
end
$$;

create or replace function public.mark_thread_read(tid uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from thread_members where thread_id = tid and user_id = me) then
    raise exception 'not a member';
  end if;
  insert into thread_reads (message_id, user_id)
  select m.id, me from thread_messages m where m.thread_id = tid
  on conflict do nothing;
end
$$;

create or replace function public.accept_thread(tid uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  update threads set status = 'inbox'
  where id = tid
    and status = 'request'
    and requested_by <> me
    and exists (select 1 from thread_members where thread_id = tid and user_id = me);
  if not found then raise exception 'request not found or not permitted'; end if;
end
$$;

grant execute on function public.signup_username(text, text) to anon, authenticated;
grant execute on function public.start_thread(text, text, uuid[]) to authenticated;
grant execute on function public.mark_thread_read(uuid) to authenticated;
grant execute on function public.accept_thread(uuid) to authenticated;
grant execute on function public.is_thread_member(uuid) to authenticated;
grant execute on function public.is_mod() to authenticated;

-- ---------------------------------------------------------------- row level security
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.post_votes enable row level security;
alter table public.comments enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.channels enable row level security;
alter table public.channel_messages enable row level security;
alter table public.threads enable row level security;
alter table public.thread_members enable row level security;
alter table public.thread_messages enable row level security;
alter table public.thread_reads enable row level security;
alter table public.debates enable row level security;
alter table public.debate_votes enable row level security;
alter table public.arguments enable row level security;
alter table public.argument_votes enable row level security;
alter table public.intros enable row level security;

create policy prof_sel on public.profiles for select to authenticated using (true);
create policy prof_ins on public.profiles for insert to authenticated with check (id = auth.uid());
create policy prof_upd on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy post_sel on public.posts for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = author)
);
create policy post_ins on public.posts for insert to authenticated with check (author = auth.uid());
create policy post_del on public.posts for delete to authenticated using (author = auth.uid());
create policy post_mod_del on public.posts for delete to authenticated using (public.is_mod());

create policy pv_sel on public.post_votes for select to authenticated using (true);
create policy pv_ins on public.post_votes for insert to authenticated with check (user_id = auth.uid());
create policy pv_del on public.post_votes for delete to authenticated using (user_id = auth.uid());

create policy cm_sel on public.comments for select to authenticated using (true);
create policy cm_ins on public.comments for insert to authenticated with check (author_id = auth.uid());
create policy cm_del on public.comments for delete to authenticated using (author_id = auth.uid());
create policy cm_mod_del on public.comments for delete to authenticated using (public.is_mod());

create policy com_sel on public.communities for select to authenticated using (true);
create policy comem_sel on public.community_members for select to authenticated using (true);
create policy comem_ins on public.community_members for insert to authenticated with check (user_id = auth.uid());
create policy comem_del on public.community_members for delete to authenticated using (user_id = auth.uid());
create policy ch_sel on public.channels for select to authenticated using (true);
create policy chm_sel on public.channel_messages for select to authenticated using (true);
create policy chm_ins on public.channel_messages for insert to authenticated with check (author_id = auth.uid());
create policy chm_mod_del on public.channel_messages for delete to authenticated using (public.is_mod());

create policy th_sel on public.threads for select to authenticated using (is_thread_member(id));
create policy th_del_request on public.threads for delete to authenticated using (
  is_thread_member(id) and status = 'request' and requested_by <> auth.uid()
);
create policy tm_sel on public.thread_members for select to authenticated using (is_thread_member(thread_id));
create policy tmsg_sel on public.thread_messages for select to authenticated using (is_thread_member(thread_id));
create policy tmsg_ins on public.thread_messages for insert to authenticated with check (
  author_id = auth.uid() and is_thread_member(thread_id)
);
create policy tr_ins on public.thread_reads for insert to authenticated with check (user_id = auth.uid());
create policy tr_sel on public.thread_reads for select to authenticated using (
  exists (
    select 1 from public.thread_messages tm
    where tm.id = message_id and is_thread_member(tm.thread_id)
  )
);

create policy db_sel on public.debates for select to authenticated using (true);
create policy db_ins on public.debates for insert to authenticated with check (created_by = auth.uid());
create policy db_mod_upd on public.debates for update to authenticated
  using (public.is_mod()) with check (public.is_mod());

create policy dv_sel on public.debate_votes for select to authenticated using (true);
create policy dv_ins on public.debate_votes for insert to authenticated with check (user_id = auth.uid());

create policy ar_sel on public.arguments for select to authenticated using (true);
create policy ar_ins on public.arguments for insert to authenticated with check (author_id = auth.uid());
create policy ar_del on public.arguments for delete to authenticated using (author_id = auth.uid());
create policy ar_mod_del on public.arguments for delete to authenticated using (public.is_mod());

create policy av_sel on public.argument_votes for select to authenticated using (true);
create policy av_ins on public.argument_votes for insert to authenticated with check (user_id = auth.uid());
create policy av_del on public.argument_votes for delete to authenticated using (user_id = auth.uid());

create policy in_sel on public.intros for select to authenticated using (
  from_id = auth.uid() or to_id = auth.uid()
);
create policy in_ins on public.intros for insert to authenticated with check (from_id = auth.uid());
create policy in_upd on public.intros for update to authenticated
  using (from_id = auth.uid() or to_id = auth.uid())
  with check (from_id = auth.uid() or to_id = auth.uid());

-- ---------------------------------------------------------------- storage (post + avatar images)
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

create policy post_images_read on storage.objects for select to public
  using (bucket_id = 'post-images');
create policy post_images_write on storage.objects for insert to authenticated
  with check (bucket_id = 'post-images' and (storage.foldername(name))[1] = (auth.uid())::text);
create policy post_images_delete on storage.objects for delete to authenticated
  using (bucket_id = 'post-images' and (storage.foldername(name))[1] = (auth.uid())::text);
