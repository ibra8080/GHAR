-- Run AFTER the new version is live: the donation and volunteer forms then save through the server,
-- so the public key no longer needs to write to these tables.
begin;
drop policy if exists "public starts a donation" on public.donors;
drop policy if exists "public applies as volunteer" on public.volunteers;
revoke insert on public.donors, public.volunteers from anon;
commit;
