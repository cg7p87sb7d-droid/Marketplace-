alter table public.listings add column if not exists image_data text;
alter table public.listings add column if not exists image_name text;

alter table public.listings drop constraint if exists listings_image_data_size_check;
alter table public.listings add constraint listings_image_data_size_check check (image_data is null or char_length(image_data) <= 1400000);

create or replace view public.published_listings
with (security_invoker = true) as
select id, brand, model, year, price, location, description, seller_name, status, created_at, image_data, image_name
from public.listings
where status = 'published';

grant select on public.published_listings to anon, authenticated;
