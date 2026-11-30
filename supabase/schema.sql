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
alter table public.customers add column if not exists previous_due numeric not null default 0;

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

-- Add remark once for existing sale_items tables (column drift).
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
  method text not null default 'cash',
  created_at timestamptz not null default now()
);

alter table public.repayments add column if not exists method text not null default 'cash';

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

-- Idempotent replay ledger and atomic mutations for offline operations.
create table if not exists public.replayed_operations (
  id text primary key,
  operation_type text not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.replayed_operations enable row level security;
drop policy if exists "replayed_operations_own" on public.replayed_operations;
create policy "replayed_operations_own" on public.replayed_operations for select using (owner_id = auth.uid());

-- Daily cashier closing reports (must exist before RLS setup)
create table if not exists public.daily_reports (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  report_date date not null,
  total_sales numeric not null default 0,
  total_orders integer not null default 0,
  due_amount numeric not null default 0,
  cash_amount numeric not null default 0,
  bkash_amount numeric not null default 0,
  nagad_amount numeric not null default 0,
  rocket_amount numeric not null default 0,
  other_amount numeric not null default 0,
  opening_cash numeric not null default 0,
  closing_cash numeric not null default 0,
  details jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, report_date)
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
alter table public.suppliers enable row level security;
alter table public.supplier_payments enable row level security;
alter table public.daily_reports enable row level security;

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
  using (exists (select 1 from public.sales sl join public.shops s on s.id = sl.shop_id where sl.id = sale_items.sale_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.sales sl join public.shops s on s.id = sl.shop_id where sl.id = sale_items.sale_id and s.owner_id = auth.uid()));
create policy "payments_own" on public.payments for all
  using (exists (select 1 from public.sales sl join public.shops s on s.id = sl.shop_id where sl.id = payments.sale_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.sales sl join public.shops s on s.id = sl.shop_id where sl.id = payments.sale_id and s.owner_id = auth.uid()));

-- Daily reports: scoped to shops owned by the current user
drop policy if exists "daily_reports_own" on public.daily_reports;
create policy "daily_reports_own" on public.daily_reports for all
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()));

-- Remove legacy single-device enforcement from databases that ran an older
-- schema. Multiple sessions/devices per account are now allowed.
do $$
declare t text;
begin
  foreach t in array array['shops','products','customers','sales','sale_items','payments','expenses','repayments','suppliers','supplier_payments'] loop
    execute format('drop trigger if exists trg_enforce_device on public.%I', t);
  end loop;
end $$;
drop function if exists public.enforce_device();
drop function if exists public.register_device(text, text, boolean);
drop table if exists public.session_devices;
drop table if exists public.devices;

/* Replay RPC block intentionally isolated for replacement:
-- Replay RPCs for offline operation recovery
create or replace function public.replay_sale(
  p_op_id text,
  p_shop_id uuid,
  p_sale jsonb,
  p_items jsonb default '[]'::jsonb,
  p_payment jsonb default null,
  p_stock jsonb default '[]'::jsonb,
  p_customer_id uuid default null,
  p_customer_delta numeric default 0
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  stock_row jsonb;
  item_row jsonb;
begin
  if not exists (select 1 from public.shops where id = p_shop_id and owner_id = auth.uid()) then
    raise exception 'Shop does not belong to current account';
  end if;
  if exists (select 1 from public.replayed_operations where id = p_op_id) then
    return;
  end if;

  insert into public.replayed_operations(id, operation_type, owner_id)
  values (p_op_id, 'sale', auth.uid());

  insert into public.sales(id, shop_id, customer_id, customer_name, total_amount, amount_given, change_due, item_count, payment_status)
  values (
    (p_sale->>'id')::uuid, p_shop_id, nullif(p_sale->>'customer_id','')::uuid,
    p_sale->>'customer_name', (p_sale->>'total_amount')::numeric,
    (p_sale->>'amount_given')::numeric, (p_sale->>'change_due')::numeric,
    (p_sale->>'item_count')::integer, p_sale->>'payment_status'
  )
  on conflict (id) do update set
    customer_id=excluded.customer_id, customer_name=excluded.customer_name,
    total_amount=excluded.total_amount, amount_given=excluded.amount_given,
    change_due=excluded.change_due, item_count=excluded.item_count,
    payment_status=excluded.payment_status;

  for item_row in select * from jsonb_array_elements(p_items) loop
    insert into public.sale_items(id, sale_id, product_id, name, quantity, price, line_total, remark)
    values (
      (item_row->>'id')::uuid, (item_row->>'sale_id')::uuid,
      nullif(item_row->>'product_id','')::uuid, item_row->>'name',
      (item_row->>'quantity')::numeric, (item_row->>'price')::numeric,
      (item_row->>'line_total')::numeric, item_row->>'remark'
    )
    on conflict (id) do update set
      name=excluded.name, quantity=excluded.quantity, price=excluded.price,
      line_total=excluded.line_total, remark=excluded.remark;
  end loop;

  if p_payment is not null then
    insert into public.payments(id, sale_id, method, amount)
    values (
      (p_payment->>'id')::uuid, (p_payment->>'sale_id')::uuid,
      p_payment->>'method', (p_payment->>'amount')::numeric
    )
    on conflict (id) do update set method=excluded.method, amount=excluded.amount;
  end if;

  for stock_row in select * from jsonb_array_elements(p_stock) loop
    update public.products
    set stock_qty = greatest(0, stock_qty - (stock_row->>'delta')::numeric), updated_at = now()
    where id = (stock_row->>'id')::uuid and shop_id = p_shop_id;
  end loop;

  if p_customer_id is not null and p_customer_delta <> 0 then
    update public.customers
    set balance_due = greatest(0, balance_due + p_customer_delta), updated_at = now()
    where id = p_customer_id and shop_id = p_shop_id;
  end if;
end;
$$;
*/

create or replace function public.replay_sale(
  p_op_id text,
  p_shop_id uuid,
  p_sale jsonb,
  p_items jsonb default '[]'::jsonb,
  p_payment jsonb default null,
  p_stock jsonb default '[]'::jsonb,
  p_customer_id uuid default null,
  p_customer_delta numeric default 0
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  stock_row jsonb;
  item_row jsonb;
  v_sale_id uuid;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;
  if p_op_id is null or btrim(p_op_id) = '' then
    raise exception 'OPERATION_ID_REQUIRED' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.shops
    where id = p_shop_id and owner_id = auth.uid()
  ) then
    raise exception 'Shop does not belong to current account';
  end if;

  v_sale_id := nullif(p_sale->>'id', '')::uuid;
  if v_sale_id is null or nullif(p_sale->>'shop_id', '')::uuid is distinct from p_shop_id then
    raise exception 'SALE_SHOP_MISMATCH' using errcode = '42501';
  end if;
  if exists (select 1 from public.sales s where s.id = v_sale_id and s.shop_id <> p_shop_id) then
    raise exception 'SALE_ID_OWNED_BY_ANOTHER_SHOP' using errcode = '42501';
  end if;
  if p_customer_id is not null and not exists (
    select 1 from public.customers c where c.id = p_customer_id and c.shop_id = p_shop_id
  ) then
    raise exception 'CUSTOMER_DOES_NOT_BELONG_TO_SHOP' using errcode = '42501';
  end if;
  if p_customer_id is not null and p_customer_id is distinct from nullif(p_sale->>'customer_id', '')::uuid then
    raise exception 'SALE_CUSTOMER_MISMATCH' using errcode = '42501';
  end if;

  if exists (select 1 from public.replayed_operations where id = p_op_id and owner_id = auth.uid() and operation_type = 'sale') then
    return;
  end if;

  insert into public.replayed_operations(id, operation_type, owner_id)
  values (p_op_id, 'sale', auth.uid());

  insert into public.sales(
    id, shop_id, customer_id, customer_name, total_amount,
    amount_given, change_due, item_count, payment_status, created_at
  )
  values (
    (p_sale->>'id')::uuid,
    p_shop_id,
    nullif(p_sale->>'customer_id', '')::uuid,
    coalesce(nullif(p_sale->>'customer_name', ''), 'Walk-in Customer'),
    (p_sale->>'total_amount')::numeric,
    (p_sale->>'amount_given')::numeric,
    (p_sale->>'change_due')::numeric,
    (p_sale->>'item_count')::integer,
    p_sale->>'payment_status',
    coalesce(nullif(p_sale->>'created_at', '')::timestamptz, now())
  )
  on conflict (id) do update set
    customer_id = excluded.customer_id,
    customer_name = excluded.customer_name,
    total_amount = excluded.total_amount,
    amount_given = excluded.amount_given,
    change_due = excluded.change_due,
    item_count = excluded.item_count,
    payment_status = excluded.payment_status;

  for item_row in select * from jsonb_array_elements(p_items) loop
    if nullif(item_row->>'sale_id', '')::uuid is distinct from v_sale_id then
      raise exception 'SALE_ITEM_PARENT_MISMATCH' using errcode = '42501';
    end if;
    if exists (
      select 1 from public.sale_items si
      where si.id = nullif(item_row->>'id', '')::uuid and si.sale_id <> v_sale_id
    ) then
      raise exception 'SALE_ITEM_ID_ALREADY_USED' using errcode = '42501';
    end if;
    insert into public.sale_items(
      id, sale_id, product_id, name, quantity, price, line_total, remark
    )
    values (
      (item_row->>'id')::uuid,
      (item_row->>'sale_id')::uuid,
      nullif(item_row->>'product_id', '')::uuid,
      item_row->>'name',
      (item_row->>'quantity')::numeric,
      (item_row->>'price')::numeric,
      (item_row->>'line_total')::numeric,
      item_row->>'remark'
    )
    on conflict (id) do update set
      name = excluded.name,
      quantity = excluded.quantity,
      price = excluded.price,
      line_total = excluded.line_total,
      remark = excluded.remark;
  end loop;

  if p_payment is not null then
    if nullif(p_payment->>'sale_id', '')::uuid is distinct from v_sale_id then
      raise exception 'PAYMENT_PARENT_MISMATCH' using errcode = '42501';
    end if;
    if exists (
      select 1 from public.payments py
      where py.id = nullif(p_payment->>'id', '')::uuid and py.sale_id <> v_sale_id
    ) then
      raise exception 'PAYMENT_ID_ALREADY_USED' using errcode = '42501';
    end if;
    insert into public.payments(id, sale_id, method, amount)
    values (
      (p_payment->>'id')::uuid,
      (p_payment->>'sale_id')::uuid,
      p_payment->>'method',
      (p_payment->>'amount')::numeric
    )
    on conflict (id) do update set
      method = excluded.method,
      amount = excluded.amount;
  end if;

  for stock_row in select * from jsonb_array_elements(p_stock) loop
    update public.products p
    set stock_qty = greatest(0, p.stock_qty - (stock_row->>'delta')::numeric),
        updated_at = now()
    where p.id = (stock_row->>'id')::uuid
      and p.shop_id = p_shop_id;
  end loop;

  if p_customer_id is not null and p_customer_delta <> 0 then
    update public.customers c
    set balance_due = greatest(0, c.balance_due + p_customer_delta),
        updated_at = now()
    where c.id = p_customer_id
      and c.shop_id = p_shop_id;
  end if;
end;
$$;

create or replace function public.replay_supplier_insert(p_op_id text, p_supplier jsonb, p_payment jsonb default null)
returns void language plpgsql security definer set search_path=pg_catalog, public
as $$
declare p_shop_id uuid; v_supplier_id uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_op_id is null or btrim(p_op_id) = '' then raise exception 'OPERATION_ID_REQUIRED' using errcode = '22023'; end if;
  p_shop_id := (p_supplier->>'shop_id')::uuid;
  v_supplier_id := (p_supplier->>'id')::uuid;
  if not exists(select 1 from public.shops where id=p_shop_id and owner_id=auth.uid()) then raise exception 'Shop does not belong to current account'; end if;
  if exists(select 1 from public.suppliers where id=v_supplier_id and shop_id<>p_shop_id) then raise exception 'SUPPLIER_ID_ALREADY_USED' using errcode='42501'; end if;
  if p_payment is not null and (
    nullif(p_payment->>'shop_id','')::uuid is distinct from p_shop_id or
    nullif(p_payment->>'supplier_id','')::uuid is distinct from v_supplier_id
  ) then raise exception 'SUPPLIER_PAYMENT_MISMATCH' using errcode='42501'; end if;
  if p_payment is not null and exists(
    select 1 from public.supplier_payments sp where sp.id=(p_payment->>'id')::uuid and (sp.shop_id<>p_shop_id or sp.supplier_id<>v_supplier_id)
  ) then raise exception 'SUPPLIER_PAYMENT_ID_ALREADY_USED' using errcode='42501'; end if;
  if exists(select 1 from public.replayed_operations where id=p_op_id and owner_id=auth.uid() and operation_type='supplier.insert') then return; end if;
  insert into public.replayed_operations(id,operation_type,owner_id) values(p_op_id,'supplier.insert',auth.uid());
  insert into public.suppliers(id,shop_id,name,phone,address,balance_due)
  values((p_supplier->>'id')::uuid,p_shop_id,p_supplier->>'name',p_supplier->>'phone',p_supplier->>'address',(p_supplier->>'balance_due')::numeric)
  on conflict(id) do update set name=excluded.name,phone=excluded.phone,address=excluded.address,balance_due=excluded.balance_due;
  if p_payment is not null then
    insert into public.supplier_payments(id,shop_id,supplier_id,amount,remark)
    values((p_payment->>'id')::uuid,p_shop_id,(p_payment->>'supplier_id')::uuid,(p_payment->>'amount')::numeric,p_payment->>'remark')
    on conflict(id) do update set amount=excluded.amount,remark=excluded.remark;
  end if;
end;
$$;

create or replace function public.replay_supplier_payment(p_op_id text,p_payment jsonb,p_supplier_id uuid,p_balance_delta numeric)
returns void language plpgsql security definer set search_path=pg_catalog, public
as $$
declare p_shop_id uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_op_id is null or btrim(p_op_id) = '' then raise exception 'OPERATION_ID_REQUIRED' using errcode = '22023'; end if;
  p_shop_id := (p_payment->>'shop_id')::uuid;
  if not exists(select 1 from public.shops where id=p_shop_id and owner_id=auth.uid()) then raise exception 'Shop does not belong to current account'; end if;
  if nullif(p_payment->>'supplier_id','')::uuid is distinct from p_supplier_id or not exists(select 1 from public.suppliers where id=p_supplier_id and shop_id=p_shop_id) then raise exception 'SUPPLIER_DOES_NOT_BELONG_TO_SHOP' using errcode='42501'; end if;
  if exists(select 1 from public.supplier_payments where id=(p_payment->>'id')::uuid and (shop_id<>p_shop_id or supplier_id<>p_supplier_id)) then raise exception 'SUPPLIER_PAYMENT_ID_ALREADY_USED' using errcode='42501'; end if;
  if exists(select 1 from public.replayed_operations where id=p_op_id and owner_id=auth.uid() and operation_type='supplier.payment') then return; end if;
  insert into public.replayed_operations(id,operation_type,owner_id) values(p_op_id,'supplier.payment',auth.uid());
  insert into public.supplier_payments(id,shop_id,supplier_id,amount,remark)
  values((p_payment->>'id')::uuid,p_shop_id,p_supplier_id,(p_payment->>'amount')::numeric,p_payment->>'remark')
  on conflict(id) do update set amount=excluded.amount,remark=excluded.remark;
  update public.suppliers s
  set balance_due=greatest(0,s.balance_due+p_balance_delta),updated_at=now()
  where s.id=p_supplier_id and s.shop_id=p_shop_id;
end;
$$;

create or replace function public.replay_repayment(p_op_id text,p_repayment jsonb,p_customer_id uuid,p_balance_delta numeric)
returns void language plpgsql security definer set search_path=pg_catalog, public
as $$
declare p_shop_id uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_op_id is null or btrim(p_op_id) = '' then raise exception 'OPERATION_ID_REQUIRED' using errcode = '22023'; end if;
  p_shop_id := (p_repayment->>'shop_id')::uuid;
  if not exists(select 1 from public.shops where id=p_shop_id and owner_id=auth.uid()) then raise exception 'Shop does not belong to current account'; end if;
  if nullif(p_repayment->>'customer_id','')::uuid is distinct from p_customer_id or not exists(select 1 from public.customers where id=p_customer_id and shop_id=p_shop_id) then raise exception 'CUSTOMER_DOES_NOT_BELONG_TO_SHOP' using errcode='42501'; end if;
  if exists(select 1 from public.repayments where id=(p_repayment->>'id')::uuid and (shop_id<>p_shop_id or customer_id<>p_customer_id)) then raise exception 'REPAYMENT_ID_ALREADY_USED' using errcode='42501'; end if;
  if exists(select 1 from public.replayed_operations where id=p_op_id and owner_id=auth.uid() and operation_type='repayment') then return; end if;
  insert into public.replayed_operations(id,operation_type,owner_id) values(p_op_id,'repayment',auth.uid());
  insert into public.repayments(id,shop_id,customer_id,amount,remark,method)
  values((p_repayment->>'id')::uuid,p_shop_id,p_customer_id,(p_repayment->>'amount')::numeric,p_repayment->>'remark',coalesce(nullif(p_repayment->>'method',''),'cash'))
  on conflict(id) do update set amount=excluded.amount,remark=excluded.remark,method=excluded.method;
  update public.customers c
  set balance_due=greatest(0,c.balance_due+p_balance_delta),updated_at=now()
  where c.id=p_customer_id and c.shop_id=p_shop_id;
end;
$$;

-- Daily cashier closing reports (must exist before RLS setup)
create table if not exists public.daily_reports (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  report_date date not null,
  total_sales numeric not null default 0,
  total_orders integer not null default 0,
  due_amount numeric not null default 0,
  cash_amount numeric not null default 0,
  bkash_amount numeric not null default 0,
  nagad_amount numeric not null default 0,
  rocket_amount numeric not null default 0,
  other_amount numeric not null default 0,
  opening_cash numeric not null default 0,
  closing_cash numeric not null default 0,
  details jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, report_date)
);

alter table public.daily_reports add column if not exists due_amount numeric not null default 0;
alter table public.daily_reports add column if not exists cash_amount numeric not null default 0;
alter table public.daily_reports add column if not exists bkash_amount numeric not null default 0;
alter table public.daily_reports add column if not exists nagad_amount numeric not null default 0;
alter table public.daily_reports add column if not exists rocket_amount numeric not null default 0;
alter table public.daily_reports add column if not exists other_amount numeric not null default 0;
alter table public.daily_reports add column if not exists details jsonb not null default '[]'::jsonb;
alter table public.daily_reports add column if not exists opening_cash numeric not null default 0;
alter table public.daily_reports add column if not exists closing_cash numeric not null default 0;

-- Reload PostgREST schema cache so new columns are queryable immediately.
notify pgrst, 'reload schema';

-- Reload PostgREST schema cache so new columns are queryable immediately.
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- Domain CHECK constraints (idempotent for live-drifted databases)
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_stock_nonnegative') then
    alter table public.products add constraint products_stock_nonnegative check (stock_qty >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_prices_nonnegative') then
    alter table public.products add constraint products_prices_nonnegative check (sell_price >= 0 and cost_price >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'customers_balance_nonnegative') then
    alter table public.customers add constraint customers_balance_nonnegative check (balance_due >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'suppliers_balance_nonnegative') then
    alter table public.suppliers add constraint suppliers_balance_nonnegative check (balance_due >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'sales_amounts_nonnegative') then
    alter table public.sales add constraint sales_amounts_nonnegative check (total_amount >= 0 and amount_given >= 0 and change_due >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'sale_items_quantity_positive') then
    alter table public.sale_items add constraint sale_items_quantity_positive check (quantity > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'sale_items_values_nonnegative') then
    alter table public.sale_items add constraint sale_items_values_nonnegative check (price >= 0 and line_total >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'payments_amount_nonnegative') then
    alter table public.payments add constraint payments_amount_nonnegative check (amount >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'expenses_amount_nonnegative') then
    alter table public.expenses add constraint expenses_amount_nonnegative check (amount >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'repayments_amount_nonnegative') then
    alter table public.repayments add constraint repayments_amount_nonnegative check (amount >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'supplier_payments_amount_nonnegative') then
    alter table public.supplier_payments add constraint supplier_payments_amount_nonnegative check (amount >= 0);
  end if;
end $$;

-- Reject cross-shop references before write.
create or replace function public.validate_relationships()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  row_data jsonb := to_jsonb(new);
  customer_id uuid;
  supplier_id uuid;
  v_sale_id uuid;
  product_id uuid;
  v_shop_id uuid;
begin
  if tg_op = 'DELETE' then
    return old;
  end if;

  v_shop_id := nullif(row_data->>'shop_id', '')::uuid;

  if tg_table_name = 'repayments' then
    customer_id := nullif(row_data->>'customer_id', '')::uuid;
    if customer_id is null or not exists (
      select 1 from public.customers c
      where c.id = customer_id and c.shop_id = v_shop_id
    ) then
      raise exception 'CROSS_SHOP_CUSTOMER' using errcode = '23514';
    end if;
  elsif tg_table_name = 'supplier_payments' then
    supplier_id := nullif(row_data->>'supplier_id', '')::uuid;
    if supplier_id is null or not exists (
      select 1 from public.suppliers s
      where s.id = supplier_id and s.shop_id = v_shop_id
    ) then
      raise exception 'CROSS_SHOP_SUPPLIER' using errcode = '23514';
    end if;
  elsif tg_table_name = 'sales' then
    customer_id := nullif(row_data->>'customer_id', '')::uuid;
    if customer_id is not null and not exists (
      select 1 from public.customers c
      where c.id = customer_id and c.shop_id = v_shop_id
    ) then
      raise exception 'CROSS_SHOP_CUSTOMER' using errcode = '23514';
    end if;
    if customer_id is null then
      new.customer_name := coalesce(nullif(new.customer_name, ''), 'Walk-in Customer');
    end if;
  elsif tg_table_name = 'sale_items' then
    v_sale_id := nullif(row_data->>'sale_id', '')::uuid;
    product_id := nullif(row_data->>'product_id', '')::uuid;
    if not exists (
      select 1 from public.sales s
      where s.id = v_sale_id
        and (
          product_id is null
          or exists (
            select 1 from public.products p
            where p.id = product_id and p.shop_id = s.shop_id
          )
        )
    ) then
      raise exception 'CROSS_SHOP_SALE_ITEM' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['repayments','supplier_payments','sales','sale_items'] loop
    execute format('drop trigger if exists trg_validate_relationships on public.%I', t);
    execute format('create trigger trg_validate_relationships before insert or update on public.%I for each row execute function public.validate_relationships()', t);
  end loop;
end $$;

-- Previous Due: add an opening/previous balance to an existing customer.
-- Idempotent via the replayed_operations ledger (same pattern as replay_repayment).
create or replace function public.replay_customer_previous_due(
  p_op_id text,
  p_customer_id uuid,
  p_shop_id uuid,
  p_amount numeric
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;
  if p_op_id is null or btrim(p_op_id) = '' then
    raise exception 'OPERATION_ID_REQUIRED' using errcode = '22023';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'AMOUNT_MUST_BE_POSITIVE' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.shops where id = p_shop_id and owner_id = auth.uid()
  ) then
    raise exception 'Shop does not belong to current account';
  end if;

  if not exists (
    select 1 from public.customers where id = p_customer_id and shop_id = p_shop_id
  ) then
    raise exception 'CUSTOMER_DOES_NOT_BELONG_TO_SHOP' using errcode = '42501';
  end if;

  if exists (select 1 from public.replayed_operations where id = p_op_id and owner_id = auth.uid() and operation_type = 'customer.previous_due') then
    return;
  end if;

  insert into public.replayed_operations(id, operation_type, owner_id)
  values (p_op_id, 'customer.previous_due', auth.uid());

  update public.customers c
  set balance_due = c.balance_due + p_amount,
      previous_due = c.previous_due + p_amount,
      updated_at = now()
  where c.id = p_customer_id
    and c.shop_id = p_shop_id;
end;
$$;

-- Revoke PostgreSQL's default PUBLIC execute grant, then allow only signed-in
-- clients to call the tenant-checked replay RPCs.
revoke all on function public.replay_sale(text, uuid, jsonb, jsonb, jsonb, jsonb, uuid, numeric) from public, anon, authenticated;
revoke all on function public.replay_supplier_insert(text, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.replay_supplier_payment(text, jsonb, uuid, numeric) from public, anon, authenticated;
revoke all on function public.replay_repayment(text, jsonb, uuid, numeric) from public, anon, authenticated;
revoke all on function public.replay_customer_previous_due(text, uuid, uuid, numeric) from public, anon, authenticated;
grant execute on function public.replay_sale(text, uuid, jsonb, jsonb, jsonb, jsonb, uuid, numeric) to authenticated;
grant execute on function public.replay_supplier_insert(text, jsonb, jsonb) to authenticated;
grant execute on function public.replay_supplier_payment(text, jsonb, uuid, numeric) to authenticated;
grant execute on function public.replay_repayment(text, jsonb, uuid, numeric) to authenticated;
grant execute on function public.replay_customer_previous_due(text, uuid, uuid, numeric) to authenticated;

-- Trigger functions execute through their triggers; clients must not call them.
revoke all on function public.validate_relationships() from public, anon, authenticated;
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke all on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

notify pgrst, 'reload schema';
