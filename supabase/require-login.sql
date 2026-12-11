-- Only logged-in accounts can use Branches.
-- Run this once in Supabase: SQL Editor -> New query -> paste all of this -> Run.
-- Before this, anyone (even without logging in) could read and post questions and answers.
-- Safe to run more than once: each rule is removed first if it is already there.

-- Questions
drop policy if exists "Anyone can read questions" on public.posts;
drop policy if exists "Anyone can ask a question" on public.posts;
drop policy if exists "Logged-in accounts can read questions" on public.posts;
create policy "Logged-in accounts can read questions" on public.posts for select
  to authenticated using (true);
drop policy if exists "Logged-in accounts can ask a question" on public.posts;
create policy "Logged-in accounts can ask a question" on public.posts for insert
  to authenticated with check (owner = auth.uid());

-- Answers
drop policy if exists "Anyone can read answers" on public.answers;
drop policy if exists "Anyone can answer" on public.answers;
drop policy if exists "Logged-in accounts can read answers" on public.answers;
create policy "Logged-in accounts can read answers" on public.answers for select
  to authenticated using (true);
drop policy if exists "Logged-in accounts can answer" on public.answers;
create policy "Logged-in accounts can answer" on public.answers for insert
  to authenticated with check (owner = auth.uid());

-- Usernames
drop policy if exists "Anyone can see usernames" on public.profiles;
drop policy if exists "Logged-in accounts can see usernames" on public.profiles;
create policy "Logged-in accounts can see usernames" on public.profiles for select
  to authenticated using (true);
