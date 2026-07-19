create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'todo',
  priority text not null default 'normal',
  due_date date,
  discipline text not null default 'Engineering',
  position integer not null default 0,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_title_length check (
    char_length(btrim(title)) between 1 and 160
  ),
  constraint tasks_description_length check (
    description is null or char_length(description) <= 4000
  ),
  constraint tasks_status_valid check (
    status in ('todo', 'in_progress', 'in_review', 'done')
  ),
  constraint tasks_priority_valid check (
    priority in ('low', 'normal', 'high')
  ),
  constraint tasks_discipline_valid check (
    discipline in ('Art', 'Audio', 'Design', 'Engineering', 'QA')
  ),
  constraint tasks_position_nonnegative check (position >= 0)
);

create index tasks_user_id_idx on public.tasks (user_id);
create index tasks_board_order_idx
  on public.tasks (user_id, status, position, created_at);

create or replace function public.set_tasks_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_tasks_updated_at
before update on public.tasks
for each row execute function public.set_tasks_updated_at();

revoke all on table public.tasks from anon;
grant select, insert, update, delete on table public.tasks to authenticated;
revoke execute on function public.set_tasks_updated_at() from public, anon, authenticated;

alter table public.tasks enable row level security;

create policy "Users can read their own tasks"
on public.tasks
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own tasks"
on public.tasks
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own tasks"
on public.tasks
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own tasks"
on public.tasks
for delete
to authenticated
using ((select auth.uid()) = user_id);
