-- Run BEFORE the version that saves the donation notices goes live. Safe for the current site (nothing uses it yet).
-- Private bucket for a copy of every donation notice that the admin sends.
-- Files are saved by our server only: no public links and no rules for visitors.
-- Planned path: <year>/<reference no.>/<DE or EN>-<date>-<time>.pdf, for example
--   2026/GHAR-2026-E642B5E5/DE-2026-12-29-1450.pdf

-- 1. Private bucket, PDF only, at most 5 MB per file
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('donation-notices', 'donation-notices', false, 5242880, array['application/pdf'])
on conflict (id) do update
set public = false, file_size_limit = 5242880, allowed_mime_types = array['application/pdf'];

-- 2. Make sure no rule lets visitors use the bucket directly
do $$
declare p record;
begin
  for p in select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and concat(qual, ' ', with_check) like '%donation-notices%'
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end $$;

-- Expected: is_public = false, file_size_limit = 5242880, rules_for_bucket = 0
select b.public as is_public, b.file_size_limit, b.allowed_mime_types,
  (select count(*) from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and concat(qual, ' ', with_check) like '%donation-notices%') as rules_for_bucket
from storage.buckets b where b.id = 'donation-notices';
