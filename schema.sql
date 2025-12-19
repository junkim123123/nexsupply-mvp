-- schema.sql

-- Needed for gen_random_uuid
create extension if not exists pgcrypto;

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),

  email text not null,
  image_url text not null,
  current_price numeric not null,

  status text not null default 'pending',

  hts_code text,
  duty_rate numeric,
  factory_price_est numeric,
  shipping_est numeric,
  brokerage_fee numeric not null default 15,
  landed_cost numeric,
  margin_boost_pct numeric,

  analysis_json jsonb,
  pro_requested boolean not null default false,
  pro_requested_at timestamptz
);

create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc);
create index if not exists inquiries_email_idx on public.inquiries (email);
create index if not exists inquiries_status_idx on public.inquiries (status);

alter table public.inquiries enable row level security;

-- No policies on inquiries by default
-- Server Actions should use the service role key to write to this table

-- Storage bucket
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Storage policies
drop policy if exists "product images public read" on storage.objects;
create policy "product images public read"
on storage.objects
for select
to public
using (bucket_id = 'product-images');

drop policy if exists "product images anon upload" on storage.objects;
create policy "product images anon upload"
on storage.objects
for insert
to anon
with check (
  bucket_id = 'product-images'
  and (
    lower(storage.extension(name)) = 'jpg'
    or lower(storage.extension(name)) = 'jpeg'
    or lower(storage.extension(name)) = 'png'
    or lower(storage.extension(name)) = 'webp'
  )
);
