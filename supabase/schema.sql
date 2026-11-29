-- Quick POS schema for Supabase (PostgreSQL)
-- Run this once in the Supabase SQL Editor (Dashboard > SQL Editor > New query).

-- shops
create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  phone text,
  address text,
  sync_status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id)
);

-- products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  category text,
  stock_qty numeric not null default 0,
  unit text,
  sell_price numeric not null default 0,
  cost_price numeric not null default 0,
  low_stock numeric not null default 5,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- customers
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  phone text,
  address text,
  balance_due numeric not null default 0,
  preferred_app text,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- sales
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete set null,
  customer_name text,
  total_amount numeric not null default 0,
  amount_given numeric not null default 0,
  change_due numeric not null default 0,
  item_count integer not null default 0,
  payment_status text not null default 'paid',
  created_at timestamptz not null default now()
);

-- Add amount_given / change_due to existing sales tables (column drift)
alter table public.sales add column if not exists amount_given numeric not null default 0;
alter table public.sales add column if not exists change_due numeric not null default 0;

-- Add drifted product / customer columns to existing tables
alter table public.products add column if not exists cost_price numeric not null default 0;
alter table public.products add column if not exists low_stock numeric not null default 5;
alter table public.customers add column if not exists preferred_app text;
alter table public.customers add column if not exists photo_url text;

-- sale_items
create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  name text,
  quantity numeric not null default 0,
  price numeric not null default 0,
  line_total numeric not null default 0,
  remark text
);

-- Add remark to existing sale_items tables (column drift)
alter table public.sale_items add column if not exists remark text;

-- Add remark column to existing sale_items tables (column drift)
alter table public.sale_items add column if not exists remark text;

-- payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id) on delete cascade,
  method text not null default 'cash',
  amount numeric not null default 0
);

-- expenses
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  category text,
  amount numeric not null default 0,
  note text,
  expense_date timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- repayments (standalone customer payments, not tied to a sale)
create table if not exists public.repayments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  amount numeric not null default 0,
  remark text,
  created_at timestamptz not null default now()
);

-- suppliers: people the shop buys inventory from.
-- balance_due = how much the supplier still needs to take from the owner (outstanding).
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  phone text,
  address text,
  balance_due numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- supplier_payments: money the owner has given to a supplier (reduces balance_due).
create table if not exists public.supplier_payments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  supplier_id uuid not null references public.suppliers (id) on delete cascade,
  amount numeric not null default 0,
  remark text,
  created_at timestamptz not null default now()
);

-- devices: single active device per user (1 device per session)
create table if not exists public.devices (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  device_id text not null,
  device_name text,
  last_seen timestamptz not null default now()
);

-- session_devices: binds a Supabase auth session to the device that created it.
-- The Auth Hook reads this to embed device_id into the access token.
create table if not exists public.session_devices (
  session_id text primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  device_id text not null,
  created_at timestamptz not null default now()
);

-- Row Level Security: each user only sees rows for their own shop.
alter table public.shops enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.repayments enable row level security;
alter table public.devices enable row level security;
alter table public.session_devices enable row level security;
alter table public.suppliers enable row level security;
alter table public.supplier_payments enable row level security;

-- shops policies
drop policy if exists "shops_select_own" on public.shops;
drop policy if exists "shops_insert_own" on public.shops;
drop policy if exists "shops_update_own" on public.shops;
create policy "shops_select_own" on public.shops for select using (owner_id = auth.uid());
create policy "shops_insert_own" on public.shops for insert with check (owner_id = auth.uid());
create policy "shops_update_own" on public.shops for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- child tables: scoped to shops owned by the current user
do $$
declare t text;
begin
  foreach t in array array['products','customers','sales','expenses','repayments','suppliers','supplier_payments'] loop
    execute format('drop policy if exists %I on public.%I', t || '_own', t);
    execute format($f$create policy %I on public.%I for all using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid())) with check (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()))$f$, t || '_own', t);
  end loop;
end $$;

-- sale_items / payments: scoped via parent sale's shop
drop policy if exists "sale_items_own" on public.sale_items;
drop policy if exists "payments_own" on public.payments;
create policy "sale_items_own" on public.sale_items for all
  using (exists (select 1 from public.sales sl join public.shops s on s.id = sl.shop_id where sl.id = sale_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.sales sl join public.shops s on s.id = sl.shop_id where sl.id = sale_id and s.owner_id = auth.uid()));
create policy "payments_own" on public.payments for all
  using (exists (select 1 from public.sales sl join public.shops s on s.id = sl.shop_id where sl.id = sale_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.sales sl join public.shops s on s.id = sl.shop_id where sl.id = sale_id and s.owner_id = auth.uid()));

-- devices: only the owner can read/write their own device row
drop policy if exists "devices_own" on public.devices;
create policy "devices_own" on public.devices for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- session_devices: owner-scoped (the Auth Hook uses the service role, not RLS)
drop policy if exists "session_devices_own" on public.session_devices;
create policy "session_devices_own" on public.session_devices for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Single-device enforcement (DB level)
-- The Auth Hook embeds the session's device_id into the access token claims.
-- This trigger rejects any write whose token device_id is not the active device.
-- If the token has no device_id claim (hook not configured yet), writes are
-- allowed so rollout is safe.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_device()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  claim_device text;
  active_device text;
begin
  claim_device := current_setting('request.jwt.claims', true)::json ->> 'device_id';
  if claim_device is null then
    return new;
  end if;
  select device_id into active_device from public.devices where owner_id = auth.uid();
  if active_device is null or active_device <> claim_device then
    raise exception 'DEVICE_BLOCKED: another device is active for this account. Log out the other device, then upload again.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['shops','products','customers','sales','sale_items','payments','expenses','repayments','suppliers','supplier_payments'] loop
    execute format('drop trigger if exists trg_enforce_device on public.%I', t);
    execute format('create trigger trg_enforce_device before insert or update on public.%I for each row execute function public.enforce_device()', t);
  end loop;
end $$;

-- Register the current session's device (called by the client after login / takeover).
-- p_claim = true  -> explicitly take over from another device (overwrites the slot).
-- p_claim = false -> only (re)bind this session to its device; never steal the slot
--                    from a different active device.
create or replace function public.register_device(p_session_id text, p_device_id text, p_device_name text default null, p_claim boolean default false)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_device text;
begin
  insert into public.session_devices (session_id, owner_id, device_id)
  values (p_session_id, auth.uid(), p_device_id)
  on conflict (session_id) do update set device_id = excluded.device_id;

  select device_id into existing_device from public.devices where owner_id = auth.uid();

  if existing_device is null or existing_device = p_device_id or p_claim then
    insert into public.devices (owner_id, device_id, device_name, last_seen)
    values (auth.uid(), p_device_id, p_device_name, now())
    on conflict (owner_id) do update
      set device_id = excluded.device_id,
          device_name = excluded.device_name,
          last_seen = now();
  else
    -- A different device owns the slot; just refresh last_seen, do not steal it.
    update public.devices set last_seen = now() where owner_id = auth.uid();
  end if;
end;
$$;

-- Reload PostgREST schema cache so new columns are queryable immediately.
notify pgrst, 'reload schema';