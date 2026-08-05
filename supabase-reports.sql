-- Run this entire file in the Supabase SQL Editor to enable machine reports.
create table if not exists public.machine_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) not null,
  machine_id int references public.machines(id) not null,
  issue_type text not null check (issue_type in ('not_working', 'leaking', 'damaged', 'other')),
  details text,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamp with time zone default now()
);

alter table public.machine_reports enable row level security;

drop policy if exists machine_reports_self_select on public.machine_reports;
drop policy if exists machine_reports_self_insert on public.machine_reports;

create policy machine_reports_self_select on public.machine_reports
  as permissive for select to authenticated using (auth.uid() = user_id);

create policy machine_reports_self_insert on public.machine_reports
  as permissive for insert to authenticated with check (
    auth.uid() = user_id
    and exists (select 1 from public.profiles p join public.machines m on m.id = machine_id where p.id = auth.uid() and p.hostel = m.hostel)
  );
