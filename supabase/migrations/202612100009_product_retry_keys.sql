begin;
alter table public.products add column if not exists creation_key uuid, add column if not exists creation_payload jsonb;
create unique index if not exists products_creation_key_unique on public.products(creation_key);
-- Existing column SELECT grants keep this internal key out of public catalogue reads.
create or replace function public.admin_create_product(p_key uuid,p_data jsonb) returns bigint
language plpgsql security definer set search_path='' as $$
declare result bigint; old_data jsonb; begin
 if not coalesce(public.is_rani_admin(),false) then raise exception 'Administrator required'; end if;
 if p_key is null or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>16000
 or length(btrim(coalesce(p_data->>'name',''))) not between 1 and 200
 or length(btrim(coalesce(p_data->>'unit',''))) not between 1 and 30 then raise exception 'Invalid product'; end if;
 perform pg_advisory_xact_lock(724106235);
 select id,creation_payload into result,old_data from public.products where creation_key=p_key;
 if found then
  if old_data is distinct from p_data then raise exception 'Creation request already used; reload products'; end if;
  return result;
 end if;
 insert into public.products(creation_key,creation_payload,name,sku,category,description,packaging,unit,price,cost,stock,minimum_quantity,export_minimum_quantity,sales_method,active,available,images,photo_url,moq,moq_export)
 values(p_key,p_data,btrim(p_data->>'name'),nullif(p_data->>'sku',''),p_data->>'category',p_data->>'description',p_data->>'packaging',p_data->>'unit',
 (p_data->>'price')::numeric,(p_data->>'cost')::numeric,(p_data->>'stock')::numeric,(p_data->>'minimum_quantity')::numeric,(p_data->>'export_minimum_quantity')::numeric,
 p_data->>'sales_method',(p_data->>'active')::boolean,(p_data->>'available')::boolean,p_data->'images',p_data->>'photo_url',p_data->>'moq',p_data->>'moq_export')
 returning id into result;
 return result;
end; $$;
revoke all on function public.admin_create_product(uuid,jsonb) from public;
grant execute on function public.admin_create_product(uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
