insert into public.labels (name, color, user_id)
select distinct
  tasks.discipline,
  case tasks.discipline
    when 'Art' then 'violet'
    when 'Audio' then 'blue'
    when 'Design' then 'amber'
    when 'Engineering' then 'cyan'
    when 'QA' then 'green'
  end,
  tasks.user_id
from public.tasks
where not exists (
  select 1
  from public.labels
  where labels.user_id = tasks.user_id
    and lower(labels.name) = lower(tasks.discipline)
)
on conflict do nothing;

insert into public.task_labels (task_id, label_id)
select tasks.id, labels.id
from public.tasks
join public.labels
  on labels.user_id = tasks.user_id
 and lower(labels.name) = lower(tasks.discipline)
on conflict do nothing;

alter table public.tasks
  drop constraint if exists tasks_discipline_valid;

alter table public.tasks
  drop column discipline;
