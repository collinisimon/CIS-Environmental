begin;

create or replace function public.delete_owned_vehicle(target_vehicle_id bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Verify ownership and lock the vehicle before removing its readings.
  perform 1
  from public.vehicles v
  join public.users u on u.user_id = v.user_id
  where v.vehicle_id = target_vehicle_id
    and u.auth_user_id = (select auth.uid())
  for update of v;

  if not found then
    return false;
  end if;

  delete from public.vehicle_odometer_readings
  where vehicle_id = target_vehicle_id;

  delete from public.vehicles
  where vehicle_id = target_vehicle_id;

  if not found then
    raise exception 'Vehicle deletion did not complete';
  end if;

  return true;
end;
$$;

revoke all on function public.delete_owned_vehicle(bigint) from public, anon;
grant execute on function public.delete_owned_vehicle(bigint) to authenticated;

commit;
