begin;
-- Record an externally completed wholesale refund; never initiates a transfer.
create or replace function public.admin_wholesale_refund(p_key uuid,p_order uuid,p_amount bigint,p_received_at timestamptz,p_reference text)
returns void language plpgsql security definer set search_path='' as $$
declare o public.orders; e public.payment_events; begin
 if not coalesce(public.is_rani_admin(),false) then raise exception 'Administrator required'; end if;
 if p_key is null or p_amount is null or p_amount<=0 or p_received_at is null or p_received_at>now()+interval '5 minutes' or p_reference is null or length(btrim(p_reference)) not between 1 and 200 then raise exception 'Invalid refund'; end if;
 select * into o from public.orders where id=p_order for update;
 if not found or o.sales_channel<>'wholesale' or o.received_paise<>o.total_paise then raise exception 'Fully paid wholesale sale required'; end if;
 select * into e from public.payment_events where event_id='wholesale-refund:'||p_key;
 if found then
  if e.order_id<>p_order or e.amount_paise<>p_amount or e.created_at<>p_received_at or e.kind<>'refund' or e.receipt_reference is distinct from btrim(p_reference) then raise exception 'Refund conflict'; end if;
  return;
 end if;
 if o.refunded_paise+p_amount>o.received_paise then raise exception 'Refund exceeds receipts'; end if;
 insert into public.payment_events(event_id,order_id,kind,amount_paise,created_at,receipt_reference) values('wholesale-refund:'||p_key,p_order,'refund',p_amount,p_received_at,btrim(p_reference));
 update public.orders set refunded_paise=refunded_paise+p_amount,payment_status=case when refunded_paise+p_amount=total_paise then 'refunded' else 'partially_refunded' end,updated_at=now() where id=p_order;
end; $$;
revoke all on function public.admin_wholesale_refund(uuid,uuid,bigint,timestamptz,text) from public;
grant execute on function public.admin_wholesale_refund(uuid,uuid,bigint,timestamptz,text) to authenticated;
notify pgrst,'reload schema';
commit;
