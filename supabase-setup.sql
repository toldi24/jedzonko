-- =====================================================================
-- JEDZONKO: konfiguracja bazy w Supabase.
-- 1) Zmień adres w linii z "ZMIEN_NA_TWOJ_EMAIL" (jedno miejsce, niżej) na swój e-mail (małymi literami).
--    Ma być IDENTYCZNY jak OWNER_EMAIL w pliku config.js.
-- 2) Supabase > SQL Editor > New query > wklej CAŁOŚĆ > Run.
-- =====================================================================

-- Dokumenty aplikacji (plan, ustawienia, przepisy użytkownika, podopieczni)
create table if not exists public.docs (
  path text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.docs enable row level security;

-- Właściciel aplikacji
create or replace function public.owner_email() returns text
language sql immutable as $$ select lower('ZMIEN_NA_TWOJ_EMAIL') $$;   -- <== TU WPISZ SWÓJ E-MAIL

create or replace function public.is_owner() returns boolean
language sql stable as $$
  select lower(coalesce(auth.jwt()->>'email','')) = public.owner_email()
$$;

-- Do kogo należy dokument (id użytkownika zapisane w ścieżce)
create or replace function public.doc_uid(p text) returns text
language sql immutable as $$
  select case when p like 'data/users/%' then split_part(p,'/',3) else split_part(p,'/',2) end
$$;

drop policy if exists docs_select on public.docs;
drop policy if exists docs_insert on public.docs;
drop policy if exists docs_update on public.docs;
drop policy if exists docs_delete on public.docs;

-- ODCZYT: własne dane; właściciel dodatkowo members/coach/orders/proposals (NIGDY prywatne data/users innych)
create policy docs_select on public.docs for select to authenticated using (
  (public.doc_uid(path) = auth.uid()::text and (path like 'data/users/%' or path like 'members/%' or path like 'coach/%' or path like 'orders/%' or path like 'proposals/%'))
  or (public.is_owner() and (path like 'members/%' or path like 'coach/%' or path like 'orders/%' or path like 'proposals/%'))
);

-- ZAPIS: własne data/users, members, coach; orders i proposals tylko właściciel
create or replace function public.can_write(p text) returns boolean
language sql stable as $$
  select (public.doc_uid(p) = auth.uid()::text and (p like 'data/users/%' or p like 'members/%' or p like 'coach/%'))
      or (public.is_owner() and (p like 'orders/%' or p like 'proposals/%'))
$$;
create policy docs_insert on public.docs for insert to authenticated with check (public.can_write(path));
create policy docs_update on public.docs for update to authenticated using (public.can_write(path)) with check (public.can_write(path));
create policy docs_delete on public.docs for delete to authenticated using (public.can_write(path));

-- Odświeżanie na żywo między urządzeniami
do $$ begin
  begin alter publication supabase_realtime add table public.docs; exception when others then null; end;
end $$;

-- ---------------------------------------------------------------------
-- LISTA ZAPROSZONYCH: tylko te adresy mogą się zalogować (jak u trenera w MoveU)
-- ---------------------------------------------------------------------
create table if not exists public.allowed_emails (email text primary key);
alter table public.allowed_emails enable row level security;  -- brak polityk = nikt z aplikacji nie widzi listy

insert into public.allowed_emails(email) values (public.owner_email()) on conflict do nothing;
-- Kolejne osoby dodajesz tak (albo w Table Editor > allowed_emails > Insert row):
-- insert into public.allowed_emails(email) values ('martyna@przyklad.pl');

create or replace function public.block_uninvited() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.allowed_emails a where a.email = lower(new.email)) then
    raise exception 'Adres nie ma dostepu';
  end if;
  return new;
end $$;

drop trigger if exists jedzonko_block_uninvited on auth.users;
create trigger jedzonko_block_uninvited before insert on auth.users
  for each row execute function public.block_uninvited();
