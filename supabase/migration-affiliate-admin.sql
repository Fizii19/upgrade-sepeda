-- =============================================================
-- UpgradeSepeda — Migration: katalog affiliate + admin + click tracking
-- Jalankan SEKALI di Supabase SQL Editor.
-- Admin: yosep.yui@gmail.com
-- =============================================================

-- ---------- 1) Kolom tambahan pada bikes ----------
alter table public.bikes
  add column if not exists image_url text,
  add column if not exists is_active boolean not null default true,
  add column if not exists slug text;

-- ---------- 2) Kategori part / rekomendasi ----------
create table if not exists public.recommendation_parts (
  id text primary key,
  nama_part text not null,
  alasan text,
  impact text,
  trigger_keluhan text[] not null default '{}',
  trigger_tujuan text[] not null default '{}',
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- 3) Produk affiliate ----------
create table if not exists public.affiliate_products (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  part_id text not null references public.recommendation_parts(id) on delete cascade,
  nama text not null,
  toko text not null default 'Shopee',
  harga numeric not null default 0,
  link_affiliate text,
  link_url text,
  is_affiliate boolean not null default true,
  foto_url text,
  active boolean not null default true,
  sort_order int not null default 0,
  click_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_affiliate_products_part on public.affiliate_products(part_id);
create index if not exists idx_affiliate_products_active on public.affiliate_products(active);

-- ---------- 4) Event klik ----------
create table if not exists public.click_events (
  id bigserial primary key,
  product_id uuid references public.affiliate_products(id) on delete set null,
  created_at timestamptz not null default now(),
  referer text,
  ip_hash text
);
create index if not exists idx_click_events_product on public.click_events(product_id);
create index if not exists idx_click_events_created on public.click_events(created_at);

-- ---------- 5) Helper admin ----------
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'yosep.yui@gmail.com';
$$;

-- ---------- 6) RPC tracking klik ----------
-- Increment counter, catat event, kembalikan link affiliate.
create or replace function public.track_click(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_link text;
begin
  update public.affiliate_products
     set click_count = click_count + 1,
         updated_at = now()
   where id = p_id
     and active = true
     and is_affiliate = true
  returning coalesce(link_url, link_affiliate) into v_link;

  if v_link is not null then
    insert into public.click_events(product_id) values (p_id);
  end if;

  return v_link;
end;
$$;

-- ---------- 7) RLS ----------
alter table public.bikes enable row level security;
alter table public.recommendation_parts enable row level security;
alter table public.affiliate_products enable row level security;
alter table public.click_events enable row level security;

-- bikes: publik baca, admin tulis
drop policy if exists bikes_read on public.bikes;
drop policy if exists bikes_admin_write on public.bikes;
create policy bikes_read on public.bikes
  for select to anon, authenticated using (true);
create policy bikes_admin_write on public.bikes
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- parts
drop policy if exists parts_read on public.recommendation_parts;
drop policy if exists parts_admin_write on public.recommendation_parts;
create policy parts_read on public.recommendation_parts
  for select to anon, authenticated
  using (active = true or public.is_admin());
create policy parts_admin_write on public.recommendation_parts
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- products
drop policy if exists products_read on public.affiliate_products;
drop policy if exists products_admin_write on public.affiliate_products;
create policy products_read on public.affiliate_products
  for select to anon, authenticated
  using (active = true or public.is_admin());
create policy products_admin_write on public.affiliate_products
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- click events: hanya admin yang boleh baca; insert via RPC definer
drop policy if exists clicks_admin_read on public.click_events;
create policy clicks_admin_read on public.click_events
  for select to authenticated using (public.is_admin());

-- ---------- 8) Grants ----------
grant usage on schema public to anon, authenticated;
grant select on public.bikes, public.recommendation_parts, public.affiliate_products to anon, authenticated;
grant insert, update, delete on public.bikes, public.recommendation_parts, public.affiliate_products to authenticated;
grant select on public.click_events to authenticated;
grant usage, select on sequence public.click_events_id_seq to authenticated;
grant execute on function public.track_click(uuid) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- 9) Amankan site_data ----------
-- Public hanya boleh baca; tulis hanya admin.
alter table public.site_data enable row level security;
do $$
declare pol record;
begin
  for pol in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'site_data'
  loop
    execute format('drop policy %I on public.site_data', pol.policyname);
  end loop;
end $$;
create policy site_data_read on public.site_data
  for select to anon, authenticated using (true);
create policy site_data_admin_all on public.site_data
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
grant select on public.site_data to anon, authenticated;
grant insert, update, delete on public.site_data to authenticated;

-- ---------- 10) Storage bucket gambar sepeda ----------
insert into storage.buckets (id, name, public)
values ('bike-images', 'bike-images', true)
on conflict (id) do nothing;

drop policy if exists bike_images_public_read on storage.objects;
drop policy if exists bike_images_admin_write on storage.objects;
create policy bike_images_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'bike-images');
create policy bike_images_admin_write on storage.objects
  for all to authenticated
  using (bucket_id = 'bike-images' and public.is_admin())
  with check (bucket_id = 'bike-images' and public.is_admin());

-- =============================================================
-- Selesai.
-- Pastikan di Supabase Auth:
--   - user yosep.yui@gmail.com sudah dibuat
--   - "Allow new users to sign up" = OFF
-- =============================================================

-- ---------- 11) Izin tabel cache untuk admin ----------
-- Tabel cache dibuat pada migrasi sebelumnya. Admin butuh hapus/ubah dari panel.
do $$
begin
  if to_regclass('public.image_cache') is not null then
    execute 'grant select, insert, update, delete on public.image_cache to authenticated';
  end if;
  if to_regclass('public.analysis_cache') is not null then
    execute 'grant select, insert, update, delete on public.analysis_cache to authenticated';
  end if;
end $$;

-- ---------- 12) Buat user admin (opsional, otomatis) ----------
-- Login admin:
--   email    : yosep.yui@gmail.com
--   password : GANTI_DENGAN_PASSWORD_KUAT_ANDA   <-- wajib diganti sebelum menjalankan SQL ini
-- Jika blok ini gagal, tidak apa-apa: buat user manual di
-- Dashboard -> Authentication -> Users -> Add user (centang Auto Confirm).
do $$
declare
  v_uid uuid;
  v_email text := 'yosep.yui@gmail.com';
  v_password text := 'GANTI_DENGAN_PASSWORD_KUAT_ANDA';
  v_identities_has_provider_id boolean;
begin
  select id into v_uid from auth.users where email = v_email;

  if v_uid is null then
    v_uid := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_uid,
      'authenticated',
      'authenticated',
      v_email,
      extensions.crypt(v_password, extensions.gen_salt('bf')),
      now(),
      jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
      jsonb_build_object('email_verified', true),
      now(),
      now()
    );

    select exists (
      select 1 from information_schema.columns
      where table_schema = 'auth'
        and table_name = 'identities'
        and column_name = 'provider_id'
    ) into v_identities_has_provider_id;

    if v_identities_has_provider_id then
      execute format(
        'insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
         values (gen_random_uuid(), %L, %L, %L::jsonb, %L, now(), now(), now())',
        v_uid::text,
        v_uid::text,
        jsonb_build_object('sub', v_uid::text, 'email', v_email, 'email_verified', true)::text,
        'email'
      );
    else
      execute format(
        'insert into auth.identities (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
         values (%L, %L, %L::jsonb, %L, now(), now(), now())',
        v_uid::text,
        v_uid::text,
        jsonb_build_object('sub', v_uid::text, 'email', v_email, 'email_verified', true)::text,
        'email'
      );
    end if;

    raise notice 'User admin % berhasil dibuat.', v_email;
  else
    raise notice 'User admin % sudah ada, dilewati.', v_email;
  end if;
exception when others then
  raise notice 'Gagal membuat user admin otomatis: %', sqlerrm;
  raise notice 'Buat manual via Dashboard -> Authentication -> Users -> Add user.';
end $$;

-- =============================================================
-- Selesai. Cek hasil: jalankan query ini untuk memastikan.
-- select email from auth.users where email = 'yosep.yui@gmail.com';
-- =============================================================
