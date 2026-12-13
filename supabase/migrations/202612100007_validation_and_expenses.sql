begin;
-- NOT VALID preserves legacy records while enforcing valid new writes.
alter table public.products drop constraint if exists products_finite_values;
alter table public.products add constraint products_finite_values check (
 stock::text not in ('NaN','Infinity','-Infinity') and
 minimum_quantity::text not in ('NaN','Infinity','-Infinity') and
 export_minimum_quantity::text not in ('NaN','Infinity','-Infinity') and
 (price is null or (price>=0 and price::text not in ('NaN','Infinity','-Infinity'))) and
 (cost is null or (cost>=0 and cost::text not in ('NaN','Infinity','-Infinity')))
) not valid;
alter table public.products drop constraint if exists products_sku_format;
alter table public.products add constraint products_sku_format check(sku is null or sku ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$') not valid;
alter table public.expenses add column if not exists request_key uuid;
create unique index if not exists expenses_request_key_unique on public.expenses(request_key) where request_key is not null;
create or replace function public.admin_record_expense(p_key uuid,p_date date,p_category text,p_description text,p_amount bigint)
returns bigint language plpgsql security definer set search_path='' as $$
declare e public.expenses; result bigint; begin
 if not coalesce(public.is_rani_admin(),false) then raise exception 'Administrator required'; end if;
 if p_key is null or p_date is null or p_category is null or p_category not in ('purchase','packaging','transportation','shipping','manufacturing','gateway_fees','other') or p_description is null or length(btrim(p_description)) not between 1 and 1000 or p_amount is null or p_amount<=0 or p_amount>100000000 then raise exception 'Invalid expense'; end if;
 perform pg_advisory_xact_lock(724106234);
 select * into e from public.expenses where request_key=p_key;
 if found then
  if e.occurred_on<>p_date or e.category<>p_category or e.description<>btrim(p_description) or e.amount_paise<>p_amount then raise exception 'Expense request already used'; end if;
  return e.id;
 end if;
 insert into public.expenses(request_key,occurred_on,category,description,amount_paise) values(p_key,p_date,p_category,btrim(p_description),p_amount) returning id into result;
 return result;
end; $$;
revoke all on function public.admin_record_expense(uuid,date,text,text,bigint) from public;
grant execute on function public.admin_record_expense(uuid,date,text,text,bigint) to authenticated;
revoke insert on public.expenses from authenticated;
create or replace function public.create_retail_order(p_key uuid,p_hash text,p_customer jsonb,p_items jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  settings public.store_settings; product public.products; item jsonb;
  order_id uuid; request_data jsonb; old_data jsonb; old_hash text;
  qty numeric; subtotal bigint := 0; costs bigint := 0; taxes bigint; line bigint;
begin
  if p_key is null or p_hash !~ '^[0-9a-f]{64}$' or p_hash is null
    or p_customer is null or p_items is null or jsonb_typeof(p_customer)<>'object'
    or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 50
    or octet_length(p_customer::text)>10000 or octet_length(p_items::text)>10000 then
    raise exception 'Invalid order';
  end if;
  if p_customer->>'country' is distinct from 'India' or coalesce(p_customer->>'pin','') !~ '^[1-9][0-9]{5}$'
    or length(coalesce(p_customer->>'name','')) not between 1 and 200
    or coalesce(p_customer->>'mobile','') !~ '^[+]?[0-9]{10,15}$'
    or length(coalesce(p_customer->>'address1','')) not between 1 and 500
    or length(coalesce(p_customer->>'city','')) not between 1 and 100
    or length(coalesce(p_customer->>'district','')) not between 1 and 100
    or length(coalesce(p_customer->>'state','')) not between 1 and 100
    or length(coalesce(p_customer->>'email',''))>254
    or (coalesce(p_customer->>'email','')<>'' and p_customer->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')
    or length(coalesce(p_customer->>'instructions',''))>1000 then raise exception 'Invalid delivery address'; end if;
  request_data := jsonb_build_object('customer',p_customer,'items',p_items);
  perform pg_advisory_xact_lock(724106232);
  select id,request_payload,access_hash into order_id,old_data,old_hash from public.orders where request_key=p_key;
  if found then
    if old_data<>request_data or old_hash<>p_hash then raise exception 'Request already used'; end if;
    return order_id;
  end if;
  select * into settings from public.store_settings where id=true;
  if not settings.checkout_enabled then raise exception 'Checkout is not configured'; end if;
  if (select count(*) from public.orders where created_at>now()-interval '1 hour' and customer->>'mobile'=p_customer->>'mobile')>=5
     or (select count(*) from public.orders where created_at>now()-interval '1 minute')>=100 then raise exception 'Too many orders'; end if;
  if (select count(distinct value->>'id') from jsonb_array_elements(p_items))<>jsonb_array_length(p_items) then raise exception 'Duplicate product'; end if;
  -- Lock products in a stable order. Prices and costs come exclusively from the DB.
  perform id from public.products where id in (select (value->>'id')::bigint from jsonb_array_elements(p_items)) order by id for update;
  for item in select value from jsonb_array_elements(p_items) loop
    qty := (item->>'quantity')::numeric;
    if qty is null or qty::text in ('NaN','Infinity','-Infinity') or qty<0.000001 or qty<>round(qty,6) or qty>100000000 then raise exception 'Invalid quantity'; end if;
    select * into product from public.products where id=(item->>'id')::bigint;
    if not found or product.active is distinct from true or product.available is distinct from true or product.sales_method not in ('buy','both')
      or product.price is null or product.price<=0 or product.cost is null or product.cost<0
      or round(product.price*100*qty)<1 or qty<product.minimum_quantity or qty>product.stock then raise exception 'Product unavailable or quantity invalid'; end if;
    subtotal := subtotal + round(product.price*100*qty)::bigint;
    costs := costs + round(product.cost*100*qty)::bigint;
  end loop;
  taxes := round(subtotal::numeric*settings.tax_bps/10000)::bigint;
  if subtotal+taxes+settings.shipping_paise>100000000 then raise exception 'Order exceeds online limit; request a quotation'; end if;
  insert into public.orders(reference,request_key,access_hash,request_payload,customer,subtotal_paise,shipping_paise,tax_paise,total_paise,cogs_paise)
    values('RANI-O-'||upper(gen_random_uuid()::text),p_key,p_hash,request_data,p_customer,subtotal,settings.shipping_paise,taxes,subtotal+taxes+settings.shipping_paise,costs) returning id into order_id;
  for item in select value from jsonb_array_elements(p_items) loop
    select * into product from public.products where id=(item->>'id')::bigint;
    qty := (item->>'quantity')::numeric;
    line := round(product.price*100*qty)::bigint;
    insert into public.order_items(order_id,product_id,name,quantity,unit,unit_price_paise,line_total_paise,line_cost_paise)
      values(order_id,product.id,product.name,qty,product.unit,round(product.price*100),line,round(product.cost*100*qty));
    update public.products set stock=stock-qty where id=product.id;
  end loop;
  insert into public.notification_events(order_id,event_key,kind) values(order_id,order_id||':placed','order_placed');
  return order_id;
end; $$;
revoke all on function public.create_retail_order(uuid,text,jsonb,jsonb) from public;
grant execute on function public.create_retail_order(uuid,text,jsonb,jsonb) to service_role;


notify pgrst,'reload schema';
commit;
