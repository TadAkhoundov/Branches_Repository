-- Branches v1.2: upvotes, best answers, reports, and Leaves sets tied to a class.
-- Run this once in Supabase: SQL Editor -> New query -> paste all of this -> Run.
-- Safe to run more than once.
--
-- It assumes the profiles table (made when Branches got accounts) has the columns id and username.

-- ===== Admin check =====
-- True when the logged-in account is the admin (TadAkhoundov).
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and lower(username) = 'tadakhoundov'
  );
$$;
grant execute on function public.is_admin() to authenticated;

-- ===== Upvotes on answers: one row per account per answer =====
create table if not exists public.votes (
  answer_id bigint not null references public.answers on delete cascade,
  voter uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (answer_id, voter)
);
alter table public.votes enable row level security;

drop policy if exists "Logged-in accounts can see votes" on public.votes;
create policy "Logged-in accounts can see votes" on public.votes for select
  to authenticated using (true);

-- You can upvote any answer except your own
drop policy if exists "You can upvote other people's answers" on public.votes;
create policy "You can upvote other people's answers" on public.votes for insert
  to authenticated with check (
    voter = auth.uid()
    and not exists (select 1 from public.answers a where a.id = answer_id and a.owner = auth.uid())
  );

drop policy if exists "You can take back your own upvote" on public.votes;
create policy "You can take back your own upvote" on public.votes for delete
  to authenticated using (voter = auth.uid());

grant select, insert, delete on public.votes to authenticated;

-- ===== Best answer: the person who asked can mark one answer as best =====
alter table public.posts add column if not exists best_answer bigint
  references public.answers on delete set null;

drop policy if exists "Askers can pick the best answer" on public.posts;
create policy "Askers can pick the best answer" on public.posts for update
  to authenticated
  using (owner = auth.uid())
  with check (
    owner = auth.uid()
    and (best_answer is null or exists (
      select 1 from public.answers a where a.id = best_answer and a.post_id = posts.id
    ))
  );

-- The best answer is the only part of a question that can be changed
revoke update on public.posts from authenticated;
grant update (best_answer) on public.posts to authenticated;

-- ===== The admin can delete answers (for example, after a report) =====
drop policy if exists "The admin can delete answers" on public.answers;
create policy "The admin can delete answers" on public.answers for delete
  to authenticated using (public.is_admin());
grant delete on public.answers to authenticated;

-- ===== Reports: anyone can flag a question or answer; only the admin sees them =====
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts on delete cascade,
  answer_id bigint references public.answers on delete cascade,
  reason text not null check (char_length(reason) between 1 and 300),
  reporter uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;

drop policy if exists "Logged-in accounts can report" on public.reports;
create policy "Logged-in accounts can report" on public.reports for insert
  to authenticated with check (reporter = auth.uid());

drop policy if exists "The admin can see reports" on public.reports;
create policy "The admin can see reports" on public.reports for select
  to authenticated using (public.is_admin());

drop policy if exists "The admin can dismiss reports" on public.reports;
create policy "The admin can dismiss reports" on public.reports for delete
  to authenticated using (public.is_admin());

grant select, insert, delete on public.reports to authenticated;

-- ===== Leaves: a set can belong to a class, so it shows up on that class's board =====
alter table public.sets add column if not exists class_name text not null default ''
  check (char_length(class_name) <= 100);
