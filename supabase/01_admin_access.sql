-- Admin access. Run BEFORE testing the preview. Safe for the currently live site.
begin;

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from public, anon, authenticated;
grant select on public.admins to service_role;

insert into public.admins (user_id)
select id from auth.users
where email in ('ADMIN_EMAIL_1', 'ADMIN_EMAIL_2') -- replace before running, do not commit real addresses
on conflict do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Replace every old policy on the three tables
do $$
declare p record;
begin
  for p in select tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in ('donors', 'volunteers', 'contact_messages')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

alter table public.donors enable row level security;
alter table public.volunteers enable row level security;
alter table public.contact_messages enable row level security;

-- Admins
create policy "admins manage donors" on public.donors
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage volunteers" on public.volunteers
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins read messages" on public.contact_messages
  for select to authenticated using (public.is_admin());
grant select, insert, update on public.donors, public.volunteers to authenticated;
grant select on public.contact_messages to authenticated;

-- Public: progress bar (only project, amount, status are granted) and the forms
create policy "public reads completed totals" on public.donors
  for select to anon using (status = 'completed');
create policy "public starts a donation" on public.donors
  for insert to anon with check (status = 'abandoned' and is_recurring_master is not true and parent_donor_id is null);
create policy "public applies as volunteer" on public.volunteers
  for insert to anon with check (status = 'pending');
create policy "public sends a message" on public.contact_messages
  for insert to anon, authenticated with check (true);

commit;

-- Expected: both admin emails
select u.email as admin_email from public.admins a join auth.users u on u.id = a.user_id;
