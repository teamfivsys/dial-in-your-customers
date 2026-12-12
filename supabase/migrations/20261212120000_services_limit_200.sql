-- Raise the per-listing services cap from 30 to 200 so a business's full
-- verified price-card list can be published (Salobiaa: 186 services, approved 2026-12-12).
begin;
alter table kdial_private.listings drop constraint listings_services_check;
alter table kdial_private.listings add constraint listings_services_check
  check (jsonb_typeof(services) = 'array' and jsonb_array_length(services) <= 200);
create or replace function kdial_private.validate_listing_arrays(record jsonb) returns void language plpgsql set search_path = '' as $$
declare a jsonb; item jsonb; key text;
begin
 foreach key in array array['services','photos','hours'] loop
  a=coalesce(record->key,'[]');
  if jsonb_typeof(a)<>'array' or jsonb_array_length(a)>(case when key='services' then 200 when key='photos' then 10 else 14 end) then raise exception 'Invalid listing arrays'; end if;
  for item in select value from jsonb_array_elements(a) loop
   if key='services' and (jsonb_typeof(item)<>'string' or length(item#>>'{}') not between 1 and 120) then raise exception 'Invalid service'; end if;
   if key='photos' and (jsonb_typeof(item)<>'string' or (item#>>'{}') !~ '^https://[^[:space:]]+$' or length(item#>>'{}')>1000) then raise exception 'Photos must use approved HTTPS URLs'; end if;
   if key='hours' and (jsonb_typeof(item)<>'object' or coalesce(length(item->>'days'),0) not between 1 and 80 or coalesce(item->>'opens','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or coalesce(item->>'closes','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') then raise exception 'Invalid supplied hours'; end if;
  end loop;
 end loop;
end $$;
commit;
