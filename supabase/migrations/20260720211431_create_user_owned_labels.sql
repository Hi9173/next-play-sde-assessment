create table public.labels (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  color text not null default 'cyan',
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint labels_name_valid check (
    name = btrim(name) and char_length(name) between 1 and 24
  ),
  constraint labels_color_valid check (
    color in ('cyan', 'violet', 'amber', 'green', 'red', 'blue', 'pink', 'slate')
  )
);

create unique index labels_user_name_unique
  on public.labels (user_id, lower(name));

create table public.task_labels (
  task_id uuid not null references public.tasks (id) on delete cascade,
  label_id uuid not null references public.labels (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, label_id)
);

create index task_labels_label_id_idx on public.task_labels (label_id);

create function public.set_labels_updated_at()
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

create trigger set_labels_updated_at
before update on public.labels
for each row execute function public.set_labels_updated_at();

revoke execute on function public.set_labels_updated_at() from public, anon, authenticated;

revoke all privileges on table public.labels from anon, authenticated;
revoke all privileges on table public.task_labels from anon, authenticated;
grant select, insert, update, delete on table public.labels to authenticated;
grant select, insert, delete on table public.task_labels to authenticated;

alter table public.labels enable row level security;
alter table public.task_labels enable row level security;

create policy "Users can read their own labels"
on public.labels
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own labels"
on public.labels
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own labels"
on public.labels
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own labels"
on public.labels
for delete
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can read their own task labels"
on public.task_labels
for select
to authenticated
using (
  exists (
    select 1
    from public.tasks
    where tasks.id = task_labels.task_id
      and tasks.user_id = (select auth.uid())
  )
  and exists (
    select 1
    from public.labels
    where labels.id = task_labels.label_id
      and labels.user_id = (select auth.uid())
  )
);

create policy "Users can assign their own labels"
on public.task_labels
for insert
to authenticated
with check (
  exists (
    select 1
    from public.tasks
    where tasks.id = task_labels.task_id
      and tasks.user_id = (select auth.uid())
  )
  and exists (
    select 1
    from public.labels
    where labels.id = task_labels.label_id
      and labels.user_id = (select auth.uid())
  )
);

create policy "Users can remove their own task labels"
on public.task_labels
for delete
to authenticated
using (
  exists (
    select 1
    from public.tasks
    where tasks.id = task_labels.task_id
      and tasks.user_id = (select auth.uid())
  )
  and exists (
    select 1
    from public.labels
    where labels.id = task_labels.label_id
      and labels.user_id = (select auth.uid())
  )
);
