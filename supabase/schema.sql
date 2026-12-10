-- =====================================================================
-- Rari Events booking backend (Supabase / PostgreSQL)
--
-- BEFORE RUNNING: change OWNER_EMAIL below (search for CHANGE_ME) to the
-- email address the owner will log in with. Then paste this whole file
-- into Supabase > SQL Editor > New query > Run. Safe to re-run.
--
-- What it sets up
--   bookings      every inquiry from the website (owner-only access)
--   booked_dates  dates that are taken (owner-only access)
--   is_date_available(d)  public yes/no check, reveals nothing else
--   next_free_dates(...)  public list of upcoming free dates
--   submit_inquiry(...)   public way to send an inquiry, re-checks the date
--   A trigger that blocks the event date when the owner approves a deal
-- =====================================================================

-- ---------- Owner list ----------
create table if not exists public.admins (
  email text primary key
);
insert into public.admins (email)
values (lower('CHANGE_ME@example.com'))           -- <-- OWNER_EMAIL
on conflict do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------- Bookings ----------
do $$ begin
  create type public.booking_status as enum ('new', 'in_talks', 'approved', 'declined');
exception when duplicate_object then null; end $$;

create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  status      public.booking_status not null default 'new',
  name        text not null check (char_length(name) between 2 and 120),
  phone       text not null check (char_length(phone) between 7 and 20),
  email       text check (email is null or char_length(email) <= 200),
  event_type  text not null check (char_length(event_type) <= 80),
  event_date  date,
  alt_date    date,
  guests      integer check (guests is null or guests between 1 and 100000),
  budget      text check (budget is null or char_length(budget) <= 80),
  services    text check (services is null or char_length(services) <= 400),
  message     text check (message is null or char_length(message) <= 6000),
  owner_notes text,
  approved_at timestamptz
);
create index if not exists bookings_created_idx on public.bookings (created_at desc);
create index if not exists bookings_status_idx  on public.bookings (status);

-- ---------- Dates that are taken ----------
-- booking_id set  -> created automatically when a deal is approved
-- booking_id null -> a date the owner blocked by hand (holiday, personal)
create table if not exists public.booked_dates (
  day        date primary key,
  booking_id uuid references public.bookings (id) on delete cascade,
  reason     text,
  created_at timestamptz not null default now()
);

-- ---------- Approve a deal = block the date (silently) ----------
create or replace function public.sync_booked_date()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Release whatever date this booking held, then re-take it if approved.
  delete from public.booked_dates where booking_id = new.id;

  if new.status = 'approved' then
    if new.event_date is null then
      raise exception 'Add an event date before approving this booking.';
    end if;
    begin
      insert into public.booked_dates (day, booking_id, reason)
      values (new.event_date, new.id, 'Approved: ' || new.name);
    exception when unique_violation then
      raise exception 'That date is already booked by another approved event.';
    end;
    if tg_op = 'INSERT' or old.status is distinct from 'approved' then
      new.approved_at := now();
    end if;
  end if;
  return new;
end;
$$;

-- The trigger runs BEFORE so approved_at is stored; the date row is
-- inserted in the same statement and rolls back with it on any error.
drop trigger if exists bookings_sync_date on public.bookings;
create trigger bookings_sync_date
  before insert or update of status, event_date on public.bookings
  for each row execute function public.sync_booked_date();

-- ---------- Public: is this date free? ----------
create or replace function public.is_date_available(d date)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select d is not null
     and d >= (now() at time zone 'Africa/Nairobi')::date
     and not exists (select 1 from public.booked_dates b where b.day = d);
$$;

-- ---------- Public: nearest free dates ----------
create or replace function public.next_free_dates(from_date date, how_many integer default 3)
returns setof date
language sql
stable
security definer
set search_path = public
as $$
  with bounds as (
    select greatest(from_date, (now() at time zone 'Africa/Nairobi')::date) as start_day
  )
  select g::date
  from bounds,
       generate_series(bounds.start_day::timestamp,
                       (bounds.start_day + 365)::timestamp,
                       interval '1 day') as g
  where not exists (select 1 from public.booked_dates b where b.day = g::date)
  order by g
  limit least(greatest(coalesce(how_many, 3), 1), 10);
$$;

-- ---------- Public: send an inquiry ----------
create or replace function public.submit_inquiry(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name  text := trim(coalesce(payload ->> 'name', ''));
  v_phone text := trim(coalesce(payload ->> 'phone', ''));
  v_type  text := trim(coalesce(payload ->> 'event_type', ''));
  v_date  date;
  v_alt   date;
  v_guests integer;
  v_id    uuid;
begin
  -- Bots fill the hidden field; pretend success and store nothing.
  if coalesce(payload ->> '_gotcha', '') <> '' then
    return jsonb_build_object('ok', true);
  end if;

  if char_length(v_name) < 2 or char_length(v_phone) < 7 or v_type = '' then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;

  begin
    v_date := nullif(payload ->> 'event_date', '')::date;
    v_alt  := nullif(payload ->> 'alt_date', '')::date;
    v_guests := nullif(payload ->> 'guests', '')::integer;
  exception when others then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end;

  -- Slow down floods from one phone number.
  if (select count(*) from public.bookings
        where phone = v_phone and created_at > now() - interval '1 hour') >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'too_many');
  end if;

  if v_date is not null and v_date < (now() at time zone 'Africa/Nairobi')::date then
    return jsonb_build_object('ok', false, 'reason', 'past_date');
  end if;

  -- Final server-side check (covers two people picking the same date at once).
  if v_date is not null and not public.is_date_available(v_date) then
    return jsonb_build_object('ok', false, 'reason', 'date_taken');
  end if;

  insert into public.bookings
    (name, phone, email, event_type, event_date, alt_date, guests, budget, services, message)
  values (
    v_name, v_phone,
    nullif(left(trim(coalesce(payload ->> 'email', '')), 200), ''),
    left(v_type, 80), v_date, v_alt, v_guests,
    nullif(left(trim(coalesce(payload ->> 'budget', '')), 80), ''),
    nullif(left(trim(coalesce(payload ->> 'services', '')), 400), ''),
    nullif(left(trim(coalesce(payload ->> 'message', '')), 6000), '')
  )
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- ---------- Security: who can do what ----------
alter table public.admins       enable row level security;
alter table public.bookings     enable row level security;
alter table public.booked_dates enable row level security;

drop policy if exists admins_read    on public.admins;
drop policy if exists bookings_owner on public.bookings;
drop policy if exists dates_owner    on public.booked_dates;

create policy admins_read on public.admins
  for select to authenticated using (public.is_admin());
create policy bookings_owner on public.bookings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy dates_owner on public.booked_dates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Visitors (anon) get no direct table access at all.
revoke all on public.admins, public.bookings, public.booked_dates from anon;
revoke all on public.admins from authenticated;
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.bookings, public.booked_dates to authenticated;

-- Functions: lock down, then open only the three public ones.
revoke execute on function public.is_admin()          from public, anon;
revoke execute on function public.sync_booked_date()  from public, anon, authenticated;
revoke execute on function public.is_date_available(date)         from public;
revoke execute on function public.next_free_dates(date, integer)  from public;
revoke execute on function public.submit_inquiry(jsonb)           from public;
grant execute on function public.is_admin()                        to authenticated;
grant execute on function public.is_date_available(date)           to anon, authenticated;
grant execute on function public.next_free_dates(date, integer)    to anon, authenticated;
grant execute on function public.submit_inquiry(jsonb)             to anon, authenticated;
