-- Run this once in the Supabase SQL Editor before testing hostel-based bookings.
alter table public.profiles add column if not exists hostel text not null default 'ashoka';
alter table public.machines add column if not exists hostel text not null default 'ashoka';

create unique index if not exists machines_hostel_label_unique on public.machines (hostel, label);

insert into public.machines (label, hostel)
select 'Machine ' || number, hostel
from (
  select generate_series(1, 6) as number, 'ashoka'::text as hostel
  union all select generate_series(1, 9), 'ashwatha'
  union all select generate_series(1, 6), 'jasmine'
  union all select generate_series(1, 6), 'jasmine_annex'
) seed
on conflict (hostel, label) do nothing;

alter table public.machines enable row level security;

drop policy if exists machines_authenticated_select on public.machines;
create policy machines_authenticated_select on public.machines
  as permissive for select to authenticated using (true);

drop policy if exists reservations_self_select on public.reservations;
drop policy if exists reservations_self_insert on public.reservations;

create policy reservations_self_select on public.reservations
  as permissive for select to authenticated using (
    auth.uid() = user_id
    or (
      status = 'active'
      and exists (select 1 from public.profiles p join public.machines m on m.id = reservations.machine_id where p.id = auth.uid() and p.hostel = m.hostel)
    )
  );

create policy reservations_self_insert on public.reservations
  as permissive for insert to authenticated with check (
    auth.uid() = user_id
    and exists (select 1 from public.profiles p join public.machines m on m.id = machine_id where p.id = auth.uid() and p.hostel = m.hostel)
  );
