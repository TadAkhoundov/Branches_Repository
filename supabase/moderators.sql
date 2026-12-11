-- Moderators: they can delete questions and answers, like the admin.
-- Run this in Supabase: SQL Editor -> New query -> paste -> Run.
-- To add another moderator, add their username (in lowercase) to the list below and run it again.

create or replace function public.is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and lower(username) in ('masonb')
  );
$$;

-- Questions: the admin or a moderator can delete
drop policy if exists "Only the admin can delete questions" on public.posts;
drop policy if exists "The admin or a moderator can delete questions" on public.posts;
create policy "The admin or a moderator can delete questions" on public.posts for delete
  to authenticated using (public.is_admin() or public.is_moderator());

-- Answers: the admin or a moderator can delete
drop policy if exists "The admin can delete answers" on public.answers;
drop policy if exists "The admin or a moderator can delete answers" on public.answers;
create policy "The admin or a moderator can delete answers" on public.answers for delete
  to authenticated using (public.is_admin() or public.is_moderator());
