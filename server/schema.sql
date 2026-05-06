create table restaurants (
  id text primary key,
  name text not null,
  category text not null,
  price text not null,
  rating numeric(2,1) not null default 0,
  review_count integer not null default 0,
  hours text not null,
  latitude numeric(10,7) not null,
  longitude numeric(10,7) not null,
  neighborhood text not null,
  description text not null,
  created_at timestamptz not null default now()
);

create table restaurant_photos (
  id bigserial primary key,
  restaurant_id text not null references restaurants(id) on delete cascade,
  url text not null,
  sort_order integer not null default 0
);

create table menu_items (
  id bigserial primary key,
  restaurant_id text not null references restaurants(id) on delete cascade,
  name text not null,
  price text not null,
  sort_order integer not null default 0
);

create table app_users (
  id text primary key,
  email text unique not null,
  name text,
  created_at timestamptz not null default now()
);

create table favorites (
  user_id text not null references app_users(id) on delete cascade,
  restaurant_id text not null references restaurants(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);

create table ratings (
  user_id text not null references app_users(id) on delete cascade,
  restaurant_id text not null references restaurants(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);

-- For a production map search, use PostgreSQL + PostGIS:
-- create extension if not exists postgis;
-- add column location geography(point, 4326);
-- create index restaurants_location_idx on restaurants using gist(location);