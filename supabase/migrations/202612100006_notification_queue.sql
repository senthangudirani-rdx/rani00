begin;
alter table public.notification_events add column if not exists attempts integer not null default 0,
 add column if not exists retry_at timestamptz, add column if not exists lease_id uuid,
 add column if not exists lease_until timestamptz, add column if not exists updated_at timestamptz not null default now();
-- Disabled events are deliberately never claimed. No activation is included.
create or replace function public.claim_notification() returns jsonb
language plpgsql security definer set search_path='' as $$
declare e public.notification_events; o public.orders; lease uuid:=gen_random_uuid(); begin
 update public.notification_events set delivery_status='failed',updated_at=now() where attempts>=5 and delivery_status='sending' and lease_until<now();
 select * into e from public.notification_events where attempts<5 and
 ((delivery_status in ('queued','retry') and (retry_at is null or retry_at<=now())) or (delivery_status='sending' and lease_until<now()))
 order by id for update skip locked limit 1;
 if not found then return null; end if;
 select * into o from public.orders where id=e.order_id;
 update public.notification_events set delivery_status='sending',attempts=attempts+1,lease_id=lease,lease_until=now()+interval '5 minutes',updated_at=now() where id=e.id;
 return jsonb_build_object('id',e.id,'eventKey',e.event_key,'kind',e.kind,'reference',o.reference,'recipient',o.customer->>'email','attempts',e.attempts+1,'lease',lease);
end; $$;
revoke all on function public.claim_notification() from public;
grant execute on function public.claim_notification() to service_role;
create or replace function public.finish_notification(p_id bigint,p_lease uuid,p_status text,p_provider text default null,p_retry timestamptz default null)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_status is null or p_status not in ('accepted','retry','failed','skipped') or (p_status='accepted' and coalesce(length(p_provider),0)=0) then raise exception 'Invalid notification result'; end if;
 update public.notification_events set delivery_status=p_status,provider_reference=p_provider,retry_at=p_retry,lease_id=null,lease_until=null,updated_at=now()
 where id=p_id and lease_id=p_lease and delivery_status='sending';
 if not found then raise exception 'Notification lease expired'; end if;
end; $$;
revoke all on function public.finish_notification(bigint,uuid,text,text,timestamptz) from public;
grant execute on function public.finish_notification(bigint,uuid,text,text,timestamptz) to service_role;
notify pgrst,'reload schema';
commit;
