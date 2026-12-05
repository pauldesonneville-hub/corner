-- Corner : distance des séances de course.
-- À coller dans Supabase > SQL Editor > New query, puis Run.
alter table public.workouts add column if not exists km numeric(6,2);
