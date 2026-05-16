create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own" on public.profiles
  for select using (auth.uid() = id);

create or replace function public.is_display_name_available(name text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select not exists (
    select 1 from public.profiles
    where lower(display_name) = lower(trim(name))
  );
$$;

grant execute on function public.is_display_name_available(text) to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  resolved_name text;
  final_name text;
  suffix int := 2;
begin
  resolved_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    split_part(new.email, '@', 1)
  );
  final_name := resolved_name;

  while exists (
    select 1 from public.profiles
    where lower(display_name) = lower(final_name)
  ) loop
    final_name := resolved_name || ' (' || suffix::text || ')';
    suffix := suffix + 1;
  end loop;

  insert into public.profiles (id, display_name)
  values (new.id, final_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

truncate table public.profiles;

insert into public.profiles (id, display_name)
with resolved as (
  select
    id,
    coalesce(
      nullif(trim(raw_user_meta_data->>'name'), ''),
      split_part(email, '@', 1)
    ) as base_name,
    row_number() over (
      partition by lower(
        coalesce(
          nullif(trim(raw_user_meta_data->>'name'), ''),
          split_part(email, '@', 1)
        )
      )
      order by created_at nulls last, id
    ) as rn
  from auth.users
)
select
  id,
  case
    when rn = 1 then base_name
    else base_name || ' (' || rn::text || ')'
  end
from resolved;

drop index if exists profiles_display_name_lower_idx;
create unique index profiles_display_name_lower_idx
  on public.profiles (lower(display_name));
