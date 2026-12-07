alter table public.vehicles
  add column nickname text,
  add column miles_per_gallon numeric,
  add constraint vehicles_miles_per_gallon_range
    check (miles_per_gallon between 0 and 100);
