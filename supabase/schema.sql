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

-- Row Level Security: each user only sees rows for their own shop.
alter table public.shops enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.repayments enable row level security;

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
  foreach t in array array['products','customers','sales','expenses','repayments'] loop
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

-- Reload PostgREST schema cache so new columns are queryable immediately.
notify pgrst, 'reload schema';