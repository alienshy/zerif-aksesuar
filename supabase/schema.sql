create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;

create schema if not exists private;
grant usage on schema private to anon, authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

drop policy if exists "Admin özünü görür" on public.admins;
create policy "Admin özünü görür" on public.admins
  for select to authenticated using (private.is_admin());

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  name text not null default 'Zərif',
  descriptor text not null default 'aksesuar',
  hero_title text not null default 'Görünüşünü tamamlayan aksesuarlar',
  hero_text text not null default 'Çanta, saat, eynək və zinət əşyaları. Bəyəndiyini səbətə at, sifarişi WhatsApp ilə göndər, biz səninlə əlaqə saxlayaq.',
  whatsapp text not null default '',
  phone text not null default '',
  instagram text not null default '',
  address text not null default '',
  currency text not null default '₼',
  delivery_fee numeric(10,2) not null default 5,
  free_delivery_from numeric(10,2) not null default 100,
  info jsonb not null default '[
    {"title":"Çatdırılma","text":"Sifarişi təsdiqlədikdən sonra 1–3 iş günü ərzində ünvana çatdırırıq."},
    {"title":"Ödəniş","text":"Məhsulu təhvil alanda nağd və ya kartla ödəyirsən."},
    {"title":"Qaytarma","text":"Məhsul uyğun gəlmədisə, 14 gün ərzində dəyişmək və ya qaytarmaq olar."}
  ]'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.categories (
  id text primary key,
  name text not null,
  sort int not null default 0
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category_id text references public.categories(id) on update cascade on delete set null,
  price numeric(10,2) not null check (price >= 0),
  old_price numeric(10,2) check (old_price is null or old_price >= 0),
  image_url text not null default '',
  image_path text not null default '',
  icon text not null default 'bag',
  color text not null default '#8A4B2E',
  is_new boolean not null default false,
  is_active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;

drop policy if exists "Hamı oxuyur" on public.settings;
create policy "Hamı oxuyur" on public.settings for select using (true);
drop policy if exists "Admin dəyişir" on public.settings;
create policy "Admin dəyişir" on public.settings for update to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists "Hamı oxuyur" on public.categories;
create policy "Hamı oxuyur" on public.categories for select using (true);
drop policy if exists "Admin əlavə edir" on public.categories;
create policy "Admin əlavə edir" on public.categories for insert to authenticated with check (private.is_admin());
drop policy if exists "Admin dəyişir" on public.categories;
create policy "Admin dəyişir" on public.categories for update to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "Admin silir" on public.categories;
create policy "Admin silir" on public.categories for delete to authenticated using (private.is_admin());

drop policy if exists "Satışdakıları hamı görür" on public.products;
create policy "Satışdakıları hamı görür" on public.products for select using (is_active or private.is_admin());
drop policy if exists "Admin əlavə edir" on public.products;
create policy "Admin əlavə edir" on public.products for insert to authenticated with check (private.is_admin());
drop policy if exists "Admin dəyişir" on public.products;
create policy "Admin dəyişir" on public.products for update to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "Admin silir" on public.products;
create policy "Admin silir" on public.products for delete to authenticated using (private.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Şəkilləri hamı görür" on storage.objects;
create policy "Şəkilləri hamı görür" on storage.objects for select using (bucket_id = 'product-images');
drop policy if exists "Admin şəkil yükləyir" on storage.objects;
create policy "Admin şəkil yükləyir" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and private.is_admin());
drop policy if exists "Admin şəkil dəyişir" on storage.objects;
create policy "Admin şəkil dəyişir" on storage.objects for update to authenticated using (bucket_id = 'product-images' and private.is_admin());
drop policy if exists "Admin şəkil silir" on storage.objects;
create policy "Admin şəkil silir" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and private.is_admin());

insert into public.categories (id, name, sort) values
  ('bags', 'Çantalar', 1),
  ('watches', 'Saatlar', 2),
  ('glasses', 'Eynəklər', 3),
  ('jewelry', 'Zinət əşyaları', 4),
  ('phone', 'Telefon qabları', 5),
  ('belts', 'Kəmərlər', 6)
on conflict (id) do nothing;

insert into public.products (name, category_id, price, old_price, icon, color, is_new, sort)
select * from (values
  ('Dəri çiyin çantası', 'bags', 89, null::numeric, 'bag', '#8A4B2E', true, 1),
  ('Zəncirli mini çanta', 'bags', 64, 75, 'chainbag', '#2F2A33', false, 2),
  ('Klassik qol saatı', 'watches', 120, null, 'watch', '#5B3A29', false, 3),
  ('Metal qolbaqlı saat', 'watches', 149, null, 'steelwatch', '#8E8A92', true, 4),
  ('Pilot gün eynəyi', 'glasses', 45, null, 'aviator', '#3D5A4C', false, 5),
  ('Dairəvi gün eynəyi', 'glasses', 39, null, 'round', '#6B3B5E', false, 6),
  ('Gümüş boyunbağı', 'jewelry', 58, null, 'necklace', '#9FA3AE', false, 7),
  ('Mirvari sırğa', 'jewelry', 35, null, 'earrings', '#E9E2D6', false, 8),
  ('Nazik qolbaq', 'jewelry', 29, 34, 'bracelet', '#B08A3E', false, 9),
  ('Silikon telefon qabı', 'phone', 15, null, 'phonecase', '#C9736B', false, 10),
  ('Şəffaf telefon qabı', 'phone', 12, null, 'phonecase', '#CFD8DC', false, 11),
  ('Dəri kəmər', 'belts', 32, null, 'belt', '#4A2C20', false, 12)
) as v(name, category_id, price, old_price, icon, color, is_new, sort)
where not exists (select 1 from public.products);
