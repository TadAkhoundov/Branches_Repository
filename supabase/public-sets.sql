-- Public Leaves sets: the admin can make a set public, and then everyone with an account can study it.
-- Run this in Supabase: SQL Editor -> New query -> paste all of this -> Run.
-- Safe to run more than once. Every set stays private until the admin makes it public.

alter table public.sets add column if not exists is_public boolean not null default false;

-- ===== Only the admin can make a set public =====
-- "Restrictive" rules are checked on top of the normal "only your own sets" rule,
-- so a set has to pass both.
drop policy if exists "Only the admin can add public sets" on public.sets;
create policy "Only the admin can add public sets" on public.sets as restrictive for insert
  to authenticated with check (not is_public or public.is_admin());

drop policy if exists "Only the admin can make sets public" on public.sets;
create policy "Only the admin can make sets public" on public.sets as restrictive for update
  to authenticated using (true) with check (not is_public or public.is_admin());

-- ===== Everyone with an account can read public sets and their cards (but not change them) =====
drop policy if exists "Logged-in accounts can read public sets" on public.sets;
create policy "Logged-in accounts can read public sets" on public.sets for select
  to authenticated using (is_public);

drop policy if exists "Logged-in accounts can read cards in public sets" on public.cards;
create policy "Logged-in accounts can read cards in public sets" on public.cards for select
  to authenticated using (exists (
    select 1 from public.sets s where s.id = set_id and s.is_public
  ));
