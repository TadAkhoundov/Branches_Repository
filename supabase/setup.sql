-- Branches database setup.
-- Run this once in Supabase: SQL Editor -> New query -> paste all of this -> Run.

-- ===== Usernames =====
-- Supabase keeps the emails and passwords (safely). This table just holds each account's username.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null check (char_length(username) between 1 and 30)
);
create unique index profiles_username_lower on public.profiles (lower(username));

-- When someone makes an account, save their username here
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username) values (new.id, new.raw_user_meta_data ->> 'username');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- The one admin account (only this user can delete questions)
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and lower(username) = 'tadakhoundov');
$$;

-- ===== Boards: questions and answers (public) =====
create table public.posts (
  id bigint generated always as identity primary key,
  class_name text not null check (char_length(class_name) <= 100),
  unit text not null check (char_length(unit) <= 50),
  grade text not null check (char_length(grade) <= 50),
  title text not null check (char_length(title) <= 200),
  body text not null check (char_length(body) <= 5000),
  author text not null check (char_length(author) <= 50),
  owner uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table public.answers (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts on delete cascade,
  body text not null check (char_length(body) <= 5000),
  author text not null check (char_length(author) <= 50),
  owner uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create index answers_post_id on public.answers (post_id);

-- ===== Leaves: flash cards (private to each account) =====
create table public.cards (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  question text not null check (char_length(question) <= 1000),
  answer text not null check (char_length(answer) <= 1000),
  created_at timestamptz not null default now()
);
create index cards_owner on public.cards (owner);

-- ===== Rules: who can do what =====
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.answers enable row level security;
alter table public.cards enable row level security;

create policy "Anyone can see usernames" on public.profiles for select using (true);

create policy "Anyone can read questions" on public.posts for select using (true);
create policy "Anyone can ask a question" on public.posts for insert
  with check (owner is not distinct from auth.uid());
create policy "Only the admin can delete questions" on public.posts for delete using (public.is_admin());

create policy "Anyone can read answers" on public.answers for select using (true);
create policy "Anyone can answer" on public.answers for insert
  with check (owner is not distinct from auth.uid());

create policy "You can only use your own cards" on public.cards for all
  using (owner = auth.uid()) with check (owner = auth.uid());

grant select on public.profiles, public.posts, public.answers to anon, authenticated;
grant insert on public.posts, public.answers to anon, authenticated;
grant delete on public.posts to authenticated;
grant select, insert, delete on public.cards to authenticated;
