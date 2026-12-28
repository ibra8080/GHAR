-- Run BEFORE the version with the privacy confirmation goes live. Safe for the current site.
alter table public.volunteers
  add column if not exists privacy_confirmed_at timestamptz,
  add column if not exists privacy_version text,
  add column if not exists keep_for_future boolean not null default false;

notify pgrst, 'reload schema';

-- Expected: new_columns = 3
select count(*) as new_columns from information_schema.columns
where table_schema = 'public' and table_name = 'volunteers'
  and column_name in ('privacy_confirmed_at', 'privacy_version', 'keep_for_future');
