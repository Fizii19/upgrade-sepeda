-- =============================================================
-- UpgradeSepeda — Tambahan: link produk affiliate & non-affiliate
-- Jalankan SEKALI di Supabase SQL Editor (aman diulang).
-- =============================================================

-- 1) Kolom baru
alter table public.affiliate_products
  add column if not exists link_url text,
  add column if not exists is_affiliate boolean not null default true;

-- 2) Pindahkan link affiliate lama ke link_url
update public.affiliate_products
set link_url = link_affiliate
where link_url is null
  and link_affiliate is not null;

-- 3) Tracking klik hanya untuk produk affiliate, pakai link_url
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

grant execute on function public.track_click(uuid) to anon, authenticated;

-- =============================================================
-- Selesai. Cek hasil:
-- select nama, is_affiliate, link_url, link_affiliate
-- from public.affiliate_products order by nama;
-- =============================================================
