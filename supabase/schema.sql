-- =============================================================
--  Auralis — Supabase schema
--  Run this once in the Supabase SQL Editor (Dashboard → SQL).
--  It is safe to re-run: every statement is idempotent.
-- =============================================================

-- -------------------------------------------------------------
-- 1. Tables
-- -------------------------------------------------------------

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.playlists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  name       text not null check (char_length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create table if not exists public.playlist_tracks (
  id          uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  provider    text not null check (provider in ('youtube', 'upload')),
  track_id    text not null,
  title       text not null,
  artist      text not null,
  thumbnail   text,
  position    integer not null default 0,
  added_at    timestamptz not null default now()
);

create table if not exists public.liked_tracks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  provider   text not null check (provider in ('youtube', 'upload')),
  track_id   text not null,
  title      text not null,
  artist     text not null,
  thumbnail  text,
  created_at timestamptz not null default now(),
  constraint liked_tracks_unique unique (user_id, provider, track_id)
);

create table if not exists public.uploads (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  file_path  text not null,
  title      text not null,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------------
-- 2. Indexes
-- -------------------------------------------------------------

create index if not exists playlists_user_id_idx        on public.playlists (user_id);
create index if not exists playlist_tracks_playlist_idx on public.playlist_tracks (playlist_id, position);
create index if not exists liked_tracks_user_id_idx     on public.liked_tracks (user_id, created_at desc);
create index if not exists uploads_user_id_idx          on public.uploads (user_id, created_at desc);

-- -------------------------------------------------------------
-- 3. Profile bootstrap trigger
--    Creates a profile row whenever a new auth user signs up.
--    Username comes from sign-up metadata; collisions get a
--    numeric suffix so sign-up never fails on a taken name.
-- -------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  candidate     text;
  suffix        integer := 0;
begin
  base_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'listener'
  );

  -- Keep usernames readable: max 32 chars before the suffix.
  base_username := left(base_username, 32);
  candidate := base_username;

  loop
    begin
      insert into public.profiles (id, username) values (new.id, candidate);
      exit;
    exception
      when unique_violation then
        suffix := suffix + 1;
        if suffix > 20 then
          candidate := base_username || '_' || substr(new.id::text, 1, 6);
          insert into public.profiles (id, username) values (new.id, candidate);
          exit;
        end if;
        candidate := base_username || suffix::text;
    end;
  end loop;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users that already exist.
insert into public.profiles (id, username)
select
  u.id,
  left(coalesce(nullif(split_part(coalesce(u.email, ''), '@', 1), ''), 'listener'), 32)
from auth.users u
on conflict (id) do nothing;

-- -------------------------------------------------------------
-- 4. Row Level Security
-- -------------------------------------------------------------

alter table public.profiles        enable row level security;
alter table public.playlists       enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.liked_tracks    enable row level security;
alter table public.uploads         enable row level security;

-- profiles ---------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- playlists --------------------------------------------------
drop policy if exists "playlists_select_own" on public.playlists;
create policy "playlists_select_own"
  on public.playlists for select
  using (auth.uid() = user_id);

drop policy if exists "playlists_insert_own" on public.playlists;
create policy "playlists_insert_own"
  on public.playlists for insert
  with check (auth.uid() = user_id);

drop policy if exists "playlists_update_own" on public.playlists;
create policy "playlists_update_own"
  on public.playlists for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "playlists_delete_own" on public.playlists;
create policy "playlists_delete_own"
  on public.playlists for delete
  using (auth.uid() = user_id);

-- playlist_tracks --------------------------------------------
-- Ownership is inherited from the parent playlist.
drop policy if exists "playlist_tracks_select_own" on public.playlist_tracks;
create policy "playlist_tracks_select_own"
  on public.playlist_tracks for select
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "playlist_tracks_insert_own" on public.playlist_tracks;
create policy "playlist_tracks_insert_own"
  on public.playlist_tracks for insert
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "playlist_tracks_update_own" on public.playlist_tracks;
create policy "playlist_tracks_update_own"
  on public.playlist_tracks for update
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "playlist_tracks_delete_own" on public.playlist_tracks;
create policy "playlist_tracks_delete_own"
  on public.playlist_tracks for delete
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

-- liked_tracks -----------------------------------------------
drop policy if exists "liked_tracks_select_own" on public.liked_tracks;
create policy "liked_tracks_select_own"
  on public.liked_tracks for select
  using (auth.uid() = user_id);

drop policy if exists "liked_tracks_insert_own" on public.liked_tracks;
create policy "liked_tracks_insert_own"
  on public.liked_tracks for insert
  with check (auth.uid() = user_id);

drop policy if exists "liked_tracks_delete_own" on public.liked_tracks;
create policy "liked_tracks_delete_own"
  on public.liked_tracks for delete
  using (auth.uid() = user_id);

-- uploads ----------------------------------------------------
drop policy if exists "uploads_select_own" on public.uploads;
create policy "uploads_select_own"
  on public.uploads for select
  using (auth.uid() = user_id);

drop policy if exists "uploads_insert_own" on public.uploads;
create policy "uploads_insert_own"
  on public.uploads for insert
  with check (auth.uid() = user_id);

drop policy if exists "uploads_delete_own" on public.uploads;
create policy "uploads_delete_own"
  on public.uploads for delete
  using (auth.uid() = user_id);

-- -------------------------------------------------------------
-- 5. Storage buckets
--    user-uploads : private  (MP3s, streamed through signed URLs)
--    avatars      : public   (profile pictures)
-- -------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('user-uploads', 'user-uploads', false)
on conflict (id) do update set public = false;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

-- Storage RLS: owner folder = first path segment = auth.uid()

drop policy if exists "uploads_objects_select_own" on storage.objects;
create policy "uploads_objects_select_own"
  on storage.objects for select
  using (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "uploads_objects_insert_own" on storage.objects;
create policy "uploads_objects_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "uploads_objects_update_own" on storage.objects;
create policy "uploads_objects_update_own"
  on storage.objects for update
  using (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "uploads_objects_delete_own" on storage.objects;
create policy "uploads_objects_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Avatars: no SELECT policy needed. The bucket is public, so files are served
-- by their public URL without RLS; skipping a broad policy also prevents
-- clients from listing every user's avatar. Only the owner may write.
drop policy if exists "avatars_objects_select_all" on storage.objects;

drop policy if exists "avatars_objects_insert_own" on storage.objects;
create policy "avatars_objects_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_objects_update_own" on storage.objects;
create policy "avatars_objects_update_own"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_objects_delete_own" on storage.objects;
create policy "avatars_objects_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
