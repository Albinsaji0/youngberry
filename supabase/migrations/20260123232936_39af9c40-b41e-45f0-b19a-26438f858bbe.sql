-- RPC function: nearby businesses with distance_meters
create or replace function public.nearby_businesses(
  center_lat double precision,
  center_lng double precision,
  radius_km double precision default 5,
  limit_count integer default 100
)
returns table (
  id uuid,
  owner_user_id uuid,
  name text,
  category text,
  logo_url text,
  banner_url text,
  main_image_url text,
  tags text[],
  phone_number text,
  website_url text,
  opening_hours jsonb,
  is_verified boolean,
  is_suspended boolean,
  supports_orders boolean,
  supports_bookings boolean,
  loyalty_enabled boolean,
  boost_credits integer,
  avg_ticket_value numeric,
  avg_discount_percent numeric,
  address text,
  city text,
  postcode text,
  postcode_prefix text,
  postcode_area text,
  latitude numeric,
  longitude numeric,
  distance_meters double precision
)
language sql
stable
security definer
set search_path = 'public'
as $$
  select
    b.id,
    b.owner_user_id,
    b.name,
    b.category,
    b.logo_url,
    b.banner_url,
    b.main_image_url,
    b.tags,
    b.phone_number,
    b.website_url,
    b.opening_hours,
    b.is_verified,
    b.is_suspended,
    b.supports_orders,
    b.supports_bookings,
    b.loyalty_enabled,
    b.boost_credits,
    b.avg_ticket_value,
    b.avg_discount_percent,
    b.address,
    b.city,
    b.postcode,
    b.postcode_prefix,
    b.postcode_area,
    b.latitude,
    b.longitude,
    ST_Distance(
      b.geo,
      ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326)::geography
    ) as distance_meters
  from public.business b
  where b.geo is not null
    and b.is_suspended is not true
    and ST_DWithin(
      b.geo,
      ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326)::geography,
      radius_km * 1000
    )
  order by distance_meters asc
  limit limit_count;
$$;