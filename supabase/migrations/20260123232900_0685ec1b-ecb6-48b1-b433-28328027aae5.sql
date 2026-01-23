-- 1) Enable PostGIS if not already enabled
create extension if not exists postgis;

-- 2) Add a generated geography point for fast spatial queries
alter table public.business
add column if not exists geo geography(Point, 4326)
generated always as (
  case
    when latitude is null or longitude is null then null
    else ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
  end
) stored;

-- 3) Index it
create index if not exists business_geo_gix
on public.business
using gist (geo);