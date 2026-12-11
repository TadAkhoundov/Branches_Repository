-- Leaves card sets (like Quizlet): every card now belongs to a set.
-- Run this once in Supabase: SQL Editor -> New query -> paste all of this -> Run.
-- Cards people already made are moved into a set called "My Cards", so nothing is lost.

-- ===== Sets: a titled group of cards, private to each account =====
create table public.sets (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  created_at timestamptz not null default now()
);
create index sets_owner on public.sets (owner);

-- Each card points to the set it is in. Deleting a set deletes its cards.
alter table public.cards add column set_id bigint references public.sets on delete cascade;

-- Put everyone's old cards into a "My Cards" set
insert into public.sets (owner, title)
  select distinct owner, 'My Cards' from public.cards;
update public.cards c set set_id = s.id
  from public.sets s
  where s.owner = c.owner and c.set_id is null;

alter table public.cards alter column set_id set not null;
create index cards_set_id on public.cards (set_id);

-- ===== Rules =====
alter table public.sets enable row level security;
create policy "You can only use your own sets" on public.sets for all
  using (owner = auth.uid()) with check (owner = auth.uid());

-- A card can only go into a set you own
drop policy "You can only use your own cards" on public.cards;
create policy "You can only use your own cards" on public.cards for all
  using (owner = auth.uid())
  with check (owner = auth.uid() and exists (
    select 1 from public.sets s where s.id = set_id and s.owner = auth.uid()
  ));

grant select, insert, update, delete on public.sets to authenticated;
grant update on public.cards to authenticated;
