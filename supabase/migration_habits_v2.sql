alter table public.habits
  add column if not exists max_streak int not null default 0;

alter table public.habits
  add column if not exists tracking_date date not null default current_date;

update public.habits
set
  max_streak = greatest(coalesce(max_streak, 0), streak),
  tracking_date = current_date
where tracking_date is null;
