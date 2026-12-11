-- Branches v1.3: profile pictures, display names, grade, and bio.
-- Run this once in Supabase: SQL Editor -> New query -> paste all of this -> Run.
-- Safe to run more than once.

-- ===== Profile details: one row per account, filled in on the Edit Profile screen =====
create table if not exists public.profile_details (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  first_name text not null default '' check (char_length(first_name) <= 30),
  last_name text not null default '' check (char_length(last_name) <= 30),
  grade text not null default '' check (grade in ('', 'Freshman', 'Sophomore', 'Junior', 'Senior')),
  bio text not null default '' check (char_length(bio) <= 150),
  -- The picture must be one of your own uploads to the avatars folder below
  avatar_url text not null default '' check (
    avatar_url = '' or (
      char_length(avatar_url) <= 500 and
      avatar_url like 'https://mvnknoghdvkltqoilbbo.supabase.co/storage/v1/object/public/avatars/' || id::text || '/%'
    )
  ),
  updated_at timestamptz not null default now()
);
alter table public.profile_details enable row level security;

drop policy if exists "Logged-in accounts can see profiles" on public.profile_details;
create policy "Logged-in accounts can see profiles" on public.profile_details for select
  to authenticated using (true);

drop policy if exists "You can make your own profile" on public.profile_details;
create policy "You can make your own profile" on public.profile_details for insert
  to authenticated with check (id = auth.uid());

drop policy if exists "You can change your own profile" on public.profile_details;
create policy "You can change your own profile" on public.profile_details for update
  to authenticated using (id = auth.uid()) with check (id = auth.uid());

grant select, insert, update on public.profile_details to authenticated;

-- ===== Profile pictures: a public "avatars" folder in Supabase Storage =====
-- Each account can only put pictures in its own folder (avatars/<account id>/...).
-- Pictures can be at most 2 MB and must be JPEG, PNG, or WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "Anyone can see profile pictures" on storage.objects;
create policy "Anyone can see profile pictures" on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "You can upload your own profile picture" on storage.objects;
create policy "You can upload your own profile picture" on storage.objects for insert
  to authenticated with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "You can replace your own profile picture" on storage.objects;
create policy "You can replace your own profile picture" on storage.objects for update
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "You can delete your own profile picture" on storage.objects;
create policy "You can delete your own profile picture" on storage.objects for delete
  to authenticated using (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );
