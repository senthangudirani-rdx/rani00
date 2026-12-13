-- Record already supplied domestic wholesale sales, not future reservations.
begin;
alter table public.payment_events add column if not exists receipt_reference text;
alter table public.orders add column if not exists sales_channel text not null default 'retail',
 add column if not exists received_paise bigint not null default 0,
 add column if not exists invoice_reference text,
 add column if not exists quotation_id bigint references public.quotation_requests(id);
create unique index if not exists payment_receipt_reference_unique on public.payment_events(order_id,receipt_reference) where receipt_reference is not null;
create unique index if not exists orders_invoice_reference_unique on public.orders(invoice_reference) where invoice_reference is not null;
create or replace function public.admin_wholesale_sale(p_key uuid,p_invoice text,p_customer jsonb,p_items jsonb,p_tax_bps integer,p_shipping bigint,p_quote bigint default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare o public.orders; p public.products; item jsonb; q numeric; price bigint; subtotal bigint:=0; costs bigint:=0; tax bigint; payload jsonb; result uuid;
begin
 if not coalesce(public.is_rani_admin(),false) then raise exception 'Administrator required'; end if;
 if p_key is null or p_invoice is null or length(btrim(p_invoice)) not between 1 and 100 or p_customer is null or jsonb_typeof(p_customer)<>'object'
 or p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 50
 or octet_length(p_items::text)>16000 or octet_length(p_customer::text)>10000
 or p_tax_bps is null or p_tax_bps not between 0 and 10000 or p_shipping is null or p_shipping not between 0 and 100000000
 or p_customer->>'country' is distinct from 'India' or length(btrim(coalesce(p_customer->>'name',''))) not between 1 and 200
 or coalesce(p_customer->>'mobile','') !~ '^[+]?[0-9]{10,15}$' then raise exception 'Invalid wholesale sale'; end if;
 payload:=jsonb_build_object('invoice',btrim(p_invoice),'customer',p_customer,'items',p_items,'tax',p_tax_bps,'shipping',p_shipping,'quote',p_quote);
 perform pg_advisory_xact_lock(724106232);
 select * into o from public.orders where request_key=p_key;
 if found then
  if o.request_payload<>payload or o.sales_channel<>'wholesale' then raise exception 'Request already used'; end if;
  return o.id;
 end if;
 if p_quote is not null then
  perform id from public.quotation_requests where id=p_quote for update;
  if not found then raise exception 'Quotation not found'; end if;
 end if;
 if (select count(distinct value->>'id') from jsonb_array_elements(p_items))<>jsonb_array_length(p_items) then raise exception 'Duplicate product'; end if;
 perform id from public.products where id in(select (value->>'id')::bigint from jsonb_array_elements(p_items)) order by id for update;
 for item in select value from jsonb_array_elements(p_items) loop
  q:=(item->>'quantity')::numeric; price:=(item->>'unit_price_paise')::bigint;
  select * into p from public.products where id=(item->>'id')::bigint;
  if not found or p.active is distinct from true or q is null or q::text in ('NaN','Infinity','-Infinity') or q<0.000001 or q<>round(q,6) or q>p.stock
   or price is null or price not between 1 and 100000000 or round(q*price)<1 or p.cost is null or p.cost::text in ('NaN','Infinity','-Infinity') or p.cost<0 then raise exception 'Invalid wholesale item or stock'; end if;
  subtotal:=subtotal+round(q*price)::bigint;costs:=costs+round(q*p.cost*100)::bigint;
 end loop;
 tax:=round(subtotal::numeric*p_tax_bps/10000)::bigint;
 if subtotal+tax+p_shipping>100000000 then raise exception 'Sale exceeds supported limit'; end if;
 insert into public.orders(reference,request_key,access_hash,request_payload,customer,subtotal_paise,shipping_paise,tax_paise,total_paise,cogs_paise,status,sales_channel,invoice_reference,quotation_id)
 values('RANI-W-'||upper(gen_random_uuid()::text),p_key,'wholesale-no-guest-access',payload,p_customer,subtotal,p_shipping,tax,subtotal+tax+p_shipping,costs,'delivered','wholesale',btrim(p_invoice),p_quote) returning id into result;
 for item in select value from jsonb_array_elements(p_items) loop
  select * into p from public.products where id=(item->>'id')::bigint;q:=(item->>'quantity')::numeric;price:=(item->>'unit_price_paise')::bigint;
  insert into public.order_items(order_id,product_id,name,quantity,unit,unit_price_paise,line_total_paise,line_cost_paise)
   values(result,p.id,p.name,q,p.unit,price,round(q*price),round(q*p.cost*100));
  update public.products set stock=stock-q where id=p.id;
 end loop;
 if p_quote is not null then update public.quotation_requests set status='Converted to Order',updated_at=now() where id=p_quote; end if;
 return result;
end; $$;
revoke all on function public.admin_wholesale_sale(uuid,text,jsonb,jsonb,integer,bigint,bigint) from public;
grant execute on function public.admin_wholesale_sale(uuid,text,jsonb,jsonb,integer,bigint,bigint) to authenticated;

create or replace function public.admin_wholesale_receipt(p_key uuid,p_order uuid,p_amount bigint,p_received_at timestamptz,p_reference text)
returns void language plpgsql security definer set search_path='' as $$
declare o public.orders; e public.payment_events; begin
 if not coalesce(public.is_rani_admin(),false) then raise exception 'Administrator required'; end if;
 if p_key is null or p_amount is null or p_amount<=0 or p_received_at is null or p_received_at>now()+interval '5 minutes' or p_reference is null or length(btrim(p_reference)) not between 1 and 200 then raise exception 'Invalid receipt'; end if;
 select * into o from public.orders where id=p_order for update;
 if not found or o.sales_channel<>'wholesale' then raise exception 'Wholesale sale required'; end if;
 select * into e from public.payment_events where event_id='wholesale:'||p_key;
 if found then
  if e.order_id<>p_order or e.amount_paise<>p_amount or e.created_at<>p_received_at or e.kind<>'wholesale_receipt' or e.receipt_reference is distinct from btrim(p_reference) then raise exception 'Receipt conflict'; end if;
  return;
 end if;
 if o.received_paise+p_amount>o.total_paise then raise exception 'Receipt exceeds outstanding'; end if;
 insert into public.payment_events(event_id,order_id,kind,amount_paise,created_at,receipt_reference) values('wholesale:'||p_key,p_order,'wholesale_receipt',p_amount,p_received_at,btrim(p_reference));
 update public.orders set received_paise=received_paise+p_amount,payment_status=case when received_paise+p_amount=total_paise then 'paid' else 'unpaid' end,updated_at=now() where id=p_order;
end; $$;
revoke all on function public.admin_wholesale_receipt(uuid,uuid,bigint,timestamptz,text) from public;
grant execute on function public.admin_wholesale_receipt(uuid,uuid,bigint,timestamptz,text) to authenticated;

create or replace function public.guard_quotation_conversion() returns trigger language plpgsql set search_path='' as $$
begin
 if new.status='Converted to Order' and old.status is distinct from new.status and not exists(select 1 from public.orders where quotation_id=new.id) then raise exception 'A linked order is required'; end if;
 return new;
end; $$;
drop trigger if exists quotation_conversion_guard on public.quotation_requests;
create trigger quotation_conversion_guard before update on public.quotation_requests for each row execute function public.guard_quotation_conversion();
notify pgrst,'reload schema';
commit;
