create table if not exists profiles (
  id uuid references auth.users primary key,
  full_name text not null,
  email text not null,
  created_at timestamp with time zone default now(),
  asap_requests_used integer not null default 0,
  asap_requests_month text,
  hostel text not null default 'ashoka' check (hostel in ('ashoka', 'ashwatha', 'jasmine', 'jasmine_annex'))
);

create table if not exists machines (
  id serial primary key,
  label text not null,
  hostel text not null check (hostel in ('ashoka', 'ashwatha', 'jasmine', 'jasmine_annex'))
);

create table if not exists reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) not null,
  machine_id int references machines(id) not null,
  slot_date date not null,
  slot_start time not null,
  slot_end time not null,
  status text not null default 'active',
  created_at timestamp with time zone default now(),
  booking_type text not null default 'scheduled' check (booking_type in ('scheduled', 'asap')),
  preferred_window text not null default 'today' check (preferred_window in ('today', 'morning', 'afternoon', 'evening')),
  queue_order integer not null default 1
);

create table if not exists machine_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) not null,
  machine_id int references machines(id) not null,
  issue_type text not null check (issue_type in ('not_working', 'leaking', 'damaged', 'other')),
  details text,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamp with time zone default now()
);

alter table profiles add column if not exists asap_requests_used integer not null default 0;
alter table profiles add column if not exists asap_requests_month text;
alter table profiles add column if not exists hostel text not null default 'ashoka';
alter table machines add column if not exists hostel text not null default 'ashoka';
alter table reservations add column if not exists booking_type text not null default 'scheduled';
alter table reservations add column if not exists preferred_window text not null default 'today';
alter table reservations add column if not exists queue_order integer not null default 1;

create unique index if not exists one_active_reservation_per_user
  on reservations (user_id)
  where status = 'active';

create unique index if not exists one_active_reservation_per_machine_slot
  on reservations (machine_id, slot_date, slot_start)
  where status = 'active';

create unique index if not exists machines_hostel_label_unique on machines (hostel, label);

alter table profiles enable row level security;
alter table machines enable row level security;
alter table reservations enable row level security;
alter table machine_reports enable row level security;

drop policy if exists profiles_self_select on profiles;
drop policy if exists profiles_self_insert on profiles;
drop policy if exists profiles_self_update on profiles;
drop policy if exists reservations_self_select on reservations;
drop policy if exists reservations_self_insert on reservations;
drop policy if exists reservations_self_update on reservations;
drop policy if exists machines_authenticated_select on machines;
drop policy if exists machine_reports_self_select on machine_reports;
drop policy if exists machine_reports_self_insert on machine_reports;

create policy profiles_self_select on profiles
  for select using (auth.uid() = id);
create policy profiles_self_insert on profiles
  for insert with check (auth.uid() = id);
create policy profiles_self_update on profiles
  for update using (auth.uid() = id);

create policy machines_authenticated_select on machines
  for select to authenticated using (true);

create policy reservations_self_select on reservations
  for select using (
    auth.uid() = user_id
    or (
      status = 'active'
      and exists (select 1 from profiles p join machines m on m.id = reservations.machine_id where p.id = auth.uid() and p.hostel = m.hostel)
    )
  );
create policy reservations_self_insert on reservations
  for insert with check (
    auth.uid() = user_id
    and exists (select 1 from profiles p join machines m on m.id = machine_id where p.id = auth.uid() and p.hostel = m.hostel)
  );
create policy reservations_self_update on reservations
  for update using (auth.uid() = user_id);

create policy machine_reports_self_select on machine_reports
  for select using (auth.uid() = user_id);
create policy machine_reports_self_insert on machine_reports
  for insert with check (
    auth.uid() = user_id
    and exists (select 1 from profiles p join machines m on m.id = machine_id where p.id = auth.uid() and p.hostel = m.hostel)
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, hostel)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)), new.email, coalesce(new.raw_user_meta_data ->> 'hostel', 'ashoka'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

insert into machines (label, hostel)
select 'Machine ' || number, hostel
from (
  select generate_series(1, 6) as number, 'ashoka'::text as hostel
  union all select generate_series(1, 9), 'ashwatha'
  union all select generate_series(1, 6), 'jasmine'
  union all select generate_series(1, 6), 'jasmine_annex'
) seed
on conflict (hostel, label) do nothing;
