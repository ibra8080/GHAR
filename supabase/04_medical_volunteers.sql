-- Run BEFORE the version with the medical questions goes live. Safe for the current site.
alter table public.volunteers
  add column if not exists medical_profession text,
  add column if not exists nationality text,
  add column if not exists years_experience smallint,
  add column if not exists humanitarian_experience text;

-- CVs may also be Word files
update storage.buckets
set allowed_mime_types = array[
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]
where id = 'volunteer-cvs';

notify pgrst, 'reload schema';

-- Expected: new_columns = 4, file_types = 3, is_public = false
select
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'volunteers'
      and column_name in ('medical_profession', 'nationality', 'years_experience', 'humanitarian_experience')) as new_columns,
  cardinality(allowed_mime_types) as file_types,
  public as is_public
from storage.buckets where id = 'volunteer-cvs';
