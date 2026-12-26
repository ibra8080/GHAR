-- Run AFTER the version with app/api/volunteer-cv is live. Makes the CV files private.
-- Uploads then only work with a permission from our server, and only admins get (short-lived) links.

-- 1. No public links any more, PDF only, at most 10 MB
update storage.buckets
set public = false, file_size_limit = 10485760, allowed_mime_types = array['application/pdf']
where id = 'volunteer-cvs';

-- 2. Remove the rules that let visitors use the bucket directly
do $$
declare p record;
begin
  for p in select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and concat(qual, ' ', with_check) like '%volunteer-cvs%'
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end $$;

-- Expected: is_public = false, remaining_rules = 0
select b.public as is_public, b.file_size_limit, b.allowed_mime_types,
  (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects') as remaining_rules
from storage.buckets b where b.id = 'volunteer-cvs';
