begin;

create or replace function public.update_owned_vehicle_details(
  target_vehicle_id bigint,
  new_nickname text,
  new_miles_per_gallon numeric
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.vehicles v
  set nickname = nullif(btrim(new_nickname), ''),
      miles_per_gallon = new_miles_per_gallon
  from public.users u
  where v.vehicle_id = target_vehicle_id
    and u.user_id = v.user_id
    and u.auth_user_id = (select auth.uid());

  return found;
end;
$$;

revoke all on function public.update_owned_vehicle_details(bigint, text, numeric) from public, anon;
grant execute on function public.update_owned_vehicle_details(bigint, text, numeric) to authenticated;

commit;
