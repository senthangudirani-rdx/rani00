-- Incremental migration; preserves existing business records.
begin;
alter table public.order_items add column if not exists returned_quantity numeric not null default 0,
 add column if not exists returned_cost_paise bigint not null default 0,
 add column if not exists restocked_quantity numeric not null default 0;
alter table public.orders add column if not exists returned_cogs_paise bigint not null default 0;
create table if not exists public.goods_returns (
 id uuid primary key, order_id uuid not null references public.orders(id),
 order_item_id bigint not null references public.order_items(id),
 quantity numeric not null check(quantity > 0 and quantity::text not in ('NaN','Infinity','-Infinity')),
 restock boolean not null, cogs_reversal_paise bigint not null check(cogs_reversal_paise>=0),
 reason text not null check(length(btrim(reason)) between 1 and 1000),
 created_at timestamptz not null default now()
);
alter table public.goods_returns enable row level security;
revoke all on public.goods_returns from public,anon,authenticated;
grant select on public.goods_returns to authenticated;
drop policy if exists admin_read on public.goods_returns;
create policy admin_read on public.goods_returns for select to authenticated using(public.is_rani_admin());
create or replace function public.admin_goods_return(p_key uuid,p_item bigint,p_quantity numeric,p_restock boolean,p_reason text)
returns uuid language plpgsql security definer set search_path='' as $$
declare i public.order_items; o public.orders; old public.goods_returns; reversal bigint; begin
 if not coalesce(public.is_rani_admin(),false) then raise exception 'Administrator required'; end if;
 if p_key is null or p_item is null or p_quantity is null or p_quantity::text in ('NaN','Infinity','-Infinity') or p_quantity<=0 or p_restock is null or p_reason is null or length(btrim(p_reason)) not between 1 and 1000 then raise exception 'Invalid return'; end if;
 perform pg_advisory_xact_lock(724106233);
 select * into old from public.goods_returns where id=p_key;
 if found then
  if old.order_item_id<>p_item or old.quantity<>p_quantity or old.restock<>p_restock or old.reason<>btrim(p_reason) then raise exception 'Return request already used'; end if;
  return old.id;
 end if;
 select * into i from public.order_items where id=p_item;
 select * into o from public.orders where id=i.order_id for update;
 if not found or o.status not in ('dispatched','delivered') or o.payment_status='unpaid' then raise exception 'Only shipped paid goods can be returned'; end if;
 select * into i from public.order_items where id=p_item for update;
 if p_quantity+i.returned_quantity>i.quantity then raise exception 'Return exceeds supplied quantity'; end if;
 -- Resaleable returns restore inventory value; damaged goods retain their cost.
 reversal:=case when p_restock then round(i.line_cost_paise::numeric*(i.restocked_quantity+p_quantity)/i.quantity)::bigint-i.returned_cost_paise else 0 end;
 reversal:=least(reversal,i.line_cost_paise-i.returned_cost_paise);
 insert into public.goods_returns values(p_key,o.id,i.id,p_quantity,p_restock,reversal,btrim(p_reason),now());
 update public.order_items set returned_quantity=returned_quantity+p_quantity,restocked_quantity=restocked_quantity+case when p_restock then p_quantity else 0 end,returned_cost_paise=returned_cost_paise+reversal where id=i.id;
 update public.orders set returned_cogs_paise=returned_cogs_paise+reversal,updated_at=now() where id=o.id;
 if p_restock then update public.products set stock=stock+p_quantity where id=i.product_id; end if;
 return p_key;
end; $$;
revoke all on function public.admin_goods_return(uuid,bigint,numeric,boolean,text) from public;
grant execute on function public.admin_goods_return(uuid,bigint,numeric,boolean,text) to authenticated;
create or replace function public.record_payment(p_gateway_order text,p_payment text,p_amount bigint,p_currency text)
returns void language plpgsql security definer set search_path='' as $$
declare o public.orders; begin
  select * into o from public.orders where gateway_order_id=p_gateway_order for update;
  if not found or p_currency is distinct from 'INR' or p_amount is distinct from o.total_paise or p_payment is null or p_payment !~ '^pay_[A-Za-z0-9]+$' then raise exception 'Payment mismatch'; end if;
  if o.payment_id is not null then
    if o.payment_id<>p_payment then raise exception 'Payment conflict'; end if;
    return;
  end if;
  update public.orders set payment_id=p_payment,payment_status='paid',
    status=case when status='cancelled' then 'payment_review' else 'processing' end,updated_at=now() where id=o.id;
  insert into public.payment_events(event_id,order_id,kind,amount_paise) values(p_payment,o.id,'captured',p_amount) on conflict do nothing;
  insert into public.notification_events(order_id,event_key,kind) values(o.id,p_payment||':confirmed','payment_confirmed') on conflict do nothing;
  if o.status<>'cancelled' then
    insert into public.notification_events(order_id,event_key,kind) values(o.id,o.id||':processing','order_processing') on conflict do nothing;
  end if;
end; $$;
revoke all on function public.record_payment(text,text,bigint,text) from public;
grant execute on function public.record_payment(text,text,bigint,text) to service_role;

create or replace function public.record_refund(p_payment text,p_refund text,p_amount bigint)
returns void language plpgsql security definer set search_path='' as $$
declare o public.orders; begin
  select * into o from public.orders where payment_id=p_payment for update;
  if not found then raise exception 'Payment not reconciled'; end if;
  if p_refund is null or p_refund !~ '^rfnd_[A-Za-z0-9]+$' or p_amount is null then raise exception 'Invalid refund'; end if;
 if exists(select 1 from public.payment_events where event_id=p_refund) then
  if not exists(select 1 from public.payment_events where event_id=p_refund and order_id=o.id and kind='refund' and amount_paise=p_amount) then raise exception 'Refund conflict'; end if;
  return;
 end if;
  if p_amount<=0 or o.refunded_paise+p_amount>o.total_paise then raise exception 'Invalid refund'; end if;
  insert into public.payment_events(event_id,order_id,kind,amount_paise) values(p_refund,o.id,'refund',p_amount);
  update public.orders set refunded_paise=refunded_paise+p_amount,
    payment_status=case when refunded_paise+p_amount=total_paise then 'refunded' else 'partially_refunded' end,updated_at=now() where id=o.id;
  insert into public.notification_events(order_id,event_key,kind) values(o.id,p_refund||':refund','refund_updated') on conflict do nothing;
end; $$;
revoke all on function public.record_refund(text,text,bigint) from public;
grant execute on function public.record_refund(text,text,bigint) to service_role;


notify pgrst,'reload schema';
commit;
