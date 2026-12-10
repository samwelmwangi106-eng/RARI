-- =====================================================================
-- UPGRADE: allow more than one event per day.
-- Only needed if you ALREADY ran an earlier version of schema.sql.
-- Run this file once in Supabase > SQL Editor, THEN run the newest
-- schema.sql again (it is safe to re-run). Existing bookings are kept.
-- =====================================================================
do $$ begin
  -- old shape: day was the primary key
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='booked_dates' and column_name='id') then
    raise notice 'Already upgraded.';
  else
    alter table public.booked_dates drop constraint if exists booked_dates_pkey;
    alter table public.booked_dates add column id uuid not null default gen_random_uuid();
    alter table public.booked_dates add primary key (id);
    alter table public.booked_dates add column if not exists full_day boolean not null default false;
    -- hand-made blocks from the old version closed the whole day
    update public.booked_dates set full_day = true where booking_id is null;
  end if;
end $$;
