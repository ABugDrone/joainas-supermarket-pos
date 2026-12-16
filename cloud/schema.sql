-- Babaji Enterprise Storebox v2.3.0 cloud schema. Free tier is sufficient.
-- One row per business. Only text and numbers are stored; logos stay local.

create extension if not exists pgcrypto;

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_email text not null,
  business_id text not null,
  tier_id text not null default 'one',
  revision bigint not null default 0,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (owner_email, business_id)
);

create table if not exists public.admin_devices (
  id text primary key,
  owner_email text not null,
  label text not null,
  kind text not null check (kind in ('computer', 'paired')),
  registered_at timestamptz not null default now()
);

create index if not exists businesses_owner_idx on public.businesses (owner_email);
create index if not exists devices_owner_idx on public.admin_devices (owner_email);

alter table public.businesses enable row level security;
alter table public.admin_devices enable row level security;

drop policy if exists "owners manage their businesses" on public.businesses;
create policy "owners manage their businesses"
on public.businesses for all
using (owner_email = coalesce(auth.jwt() ->> 'email', ''))
with check (owner_email = coalesce(auth.jwt() ->> 'email', ''));

drop policy if exists "owners manage their devices" on public.admin_devices;
create policy "owners manage their devices"
on public.admin_devices for all
using (owner_email = coalesce(auth.jwt() ->> 'email', ''))
with check (owner_email = coalesce(auth.jwt() ->> 'email', ''));

create or replace function public.enforce_admin_device_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.admin_devices where owner_email = new.owner_email) >= 2 then
    raise exception 'Contact admin to connect another device.';
  end if;
  return new;
end;
$$;

drop trigger if exists admin_device_limit on public.admin_devices;
create trigger admin_device_limit
before insert on public.admin_devices
for each row execute function public.enforce_admin_device_limit();

-- A tier bundle owns a fixed number of business rows. A 2-5 bundle can never
-- be grown to a sixth row, and a 1-business bundle can never be grown to two.
create or replace function public.enforce_business_tier_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit integer;
  v_count integer;
begin
  v_limit := case new.tier_id
    when 'one' then 1
    when 'small' then 5
    when 'medium' then 10
    else 0
  end;
  if v_limit = 0 then
    raise exception 'This plan has reached its business limit.';
  end if;
  select count(*) into v_count
  from public.businesses
  where owner_email = new.owner_email
    and tier_id = new.tier_id
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);
  if v_count >= v_limit then
    raise exception 'This plan has reached its business limit.';
  end if;
  return new;
end;
$$;

drop trigger if exists business_tier_limit on public.businesses;
create trigger business_tier_limit
before insert or update of tier_id, business_id, owner_email on public.businesses
for each row execute function public.enforce_business_tier_limit();

-- Merge a complete snapshot into the business row. Records are keyed by id in
-- the client, so repeated sends cannot duplicate sales or stock movements.
create or replace function public.merge_business_snapshot(
  p_owner_email text,
  p_business_id text,
  p_tier_id text,
  p_revision bigint,
  p_data jsonb
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_revision bigint;
begin
  if coalesce(auth.jwt() ->> 'email', '') <> p_owner_email then
    raise exception 'Not allowed.';
  end if;

  insert into public.businesses (owner_email, business_id, tier_id, revision, data, updated_at)
  values (p_owner_email, p_business_id, p_tier_id, p_revision,
          jsonb_build_object('tierId', p_tier_id, 'records', p_data), now())
  on conflict (owner_email, business_id)
  do update set
    tier_id = excluded.tier_id,
    revision = greatest(public.businesses.revision, excluded.revision),
    data = excluded.data,
    updated_at = now();

  select revision into v_revision
  from public.businesses
  where owner_email = p_owner_email and business_id = p_business_id;
  return v_revision;
end;
$$;

-- Optional scheduled job: keeps only the last 30 days of activity in the cloud.
create or replace function public.cleanup_old_cloud_audit()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cutoff bigint := (extract(epoch from now() - interval '30 days') * 1000)::bigint;
  v_count integer := 0;
begin
  update public.businesses b
  set data = jsonb_set(
        b.data,
        '{records,audit}',
        coalesce((
          select jsonb_agg(entry.value order by entry.ordinality)
          from jsonb_array_elements(b.data -> 'records' -> 'audit')
               with ordinality as entry(value, ordinality)
          where coalesce((entry.value ->> 'timestamp')::bigint, 0) >= v_cutoff
        ), '[]'::jsonb),
        false
      ),
      updated_at = now()
  where b.data -> 'records' -> 'audit' is not null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

grant execute on function public.merge_business_snapshot(text, text, text, bigint, jsonb) to authenticated;
grant execute on function public.cleanup_old_cloud_audit() to authenticated;

-- Schedule in the cloud dashboard (pg_cron), yearly or daily:
-- select public.cleanup_old_cloud_audit();
