-- Apply in Supabase SQL Editor as the database owner. Transactional and rerunnable.
-- Existing rows and the legacy numeric unit column are preserved.
begin;

alter table public.quotation_requests
  add column if not exists quantity_unit text,
  add column if not exists shipping_method text,
  add column if not exists submission_key uuid,
  add column if not exists submission_payload jsonb,
  add column if not exists reference text;

create unique index if not exists quotation_submission_key_unique
  on public.quotation_requests(submission_key);
create unique index if not exists quotation_reference_unique
  on public.quotation_requests(reference);
create index if not exists quotation_created_at_idx
  on public.quotation_requests(created_at);
create index if not exists quotation_phone_created_idx
  on public.quotation_requests(whatsapp_number, created_at);

alter table public.quotation_requests enable row level security;
drop policy if exists "Allow public quotation requests" on public.quotation_requests;
revoke all on public.quotation_requests from anon, authenticated;
grant select on public.quotation_requests to authenticated;
drop policy if exists "Admin can read quotations" on public.quotation_requests;
create policy "Admin can read quotations" on public.quotation_requests
  for select to authenticated
  using (auth.uid() = 'e11e2f68-87bf-43c8-8384-317d78c3c9d7'::uuid);

-- RLS does not cover TRUNCATE. Remove unnecessary table-level privileges.
revoke truncate, references, trigger on public.products from anon, authenticated;
revoke insert, update, delete on public.products from anon;

create or replace function public.submit_quotation(p_key uuid, p_payload jsonb)
returns text
language plpgsql
security definer
set search_path = ''
set statement_timeout = '5s'
as $$
declare
  v_field text;
  v_phone text;
  v_reference text;
  v_existing jsonb;
  v_quantity numeric;
begin
  if p_key is null or p_payload is null
     or jsonb_typeof(p_payload) <> 'object'
     or octet_length(p_payload::text) > 16000 then
    raise exception 'Invalid quotation request' using errcode = '22023';
  end if;
  foreach v_field in array array['customer_type','customer_name','company_name',
    'whatsapp_number','email','market','product_name','quantity','quantity_unit',
    'packaging_requirements','destination_country','destination_port','shipping_method','notes'] loop
    if jsonb_typeof(p_payload->v_field) is distinct from 'string' then
      raise exception 'Invalid quotation fields' using errcode = '22023';
    end if;
  end loop;
  foreach v_field in array array['customer_name','product_name','destination_country','destination_port'] loop
    if length(btrim(p_payload->>v_field)) = 0 or length(p_payload->>v_field) > 500 then
      raise exception 'Required quotation fields are missing or too long' using errcode = '22023';
    end if;
  end loop;
  if p_payload->>'customer_type' not in ('Individual','Company')
     or p_payload->>'market' not in ('Domestic','International')
     or p_payload->>'quantity_unit' not in ('Kg','Grams','Litres','Pieces','Tonnes','Cartons')
     or p_payload->>'shipping_method' not in ('Not Decided','Air Freight','Sea Freight','Road Transportation')
     or jsonb_typeof(p_payload->'sample_requested') is distinct from 'boolean'
     or length(p_payload->>'company_name') > 200
     or length(p_payload->>'email') > 254
     or length(p_payload->>'packaging_requirements') > 500
     or length(p_payload->>'notes') > 3000
     or (p_payload->>'customer_type' = 'Company' and length(btrim(p_payload->>'company_name')) = 0)
     or (p_payload->>'market' = 'Domestic' and p_payload->>'destination_country' <> 'India')
     or (p_payload->>'email' <> '' and p_payload->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$') then
    raise exception 'Invalid quotation fields' using errcode = '22023';
  end if;
  v_phone := p_payload->>'whatsapp_number';
  if v_phone !~ '^[+]?[0-9]{7,15}$' or p_payload->>'quantity' !~ '^[0-9]{1,9}([.][0-9]{1,6})?$' then
    raise exception 'Invalid phone number or quantity' using errcode = '22023';
  end if;
  v_quantity := (p_payload->>'quantity')::numeric;
  if v_quantity <= 0 or v_quantity > 100000000 then
    raise exception 'Invalid quantity' using errcode = '22023';
  end if;

  -- One transaction serializes duplicate/rate-limit checks across all instances.
  perform pg_advisory_xact_lock(724106231);
  select reference, submission_payload into v_reference, v_existing
    from public.quotation_requests where submission_key = p_key;
  if found then
    if v_existing <> p_payload then
      raise exception 'Submission key already used' using errcode = '22023';
    end if;
    return v_reference;
  end if;
  if (select count(*) from public.quotation_requests
      where created_at > now() - interval '1 hour'
        and ltrim(whatsapp_number, '+') = ltrim(v_phone, '+')) >= 5
     or (select count(*) from public.quotation_requests
         where created_at > now() - interval '1 minute') >= 100 then
    raise exception 'Too many requests. Please try again later.' using errcode = 'P0001';
  end if;
  v_reference := 'RANI-Q-' || upper(gen_random_uuid()::text);
  insert into public.quotation_requests (
    customer_type, customer_name, company_name, whatsapp_number, email,
    market, product_name, quantity, quantity_unit, packaging_requirements,
    destination_country, destination_port, sample_requested, notes,
    shipping_method, status, submission_key, submission_payload, reference
  ) values (
    p_payload->>'customer_type', btrim(p_payload->>'customer_name'),
    nullif(btrim(p_payload->>'company_name'), ''), v_phone,
    nullif(p_payload->>'email', ''), p_payload->>'market',
    btrim(p_payload->>'product_name'), v_quantity::text, p_payload->>'quantity_unit',
    p_payload->>'packaging_requirements', btrim(p_payload->>'destination_country'),
    btrim(p_payload->>'destination_port'), (p_payload->>'sample_requested')::boolean,
    p_payload->>'notes', p_payload->>'shipping_method', 'pending',
    p_key, p_payload, v_reference
  );
  return v_reference;
end;
$$;
revoke all on function public.submit_quotation(uuid,jsonb) from public;
grant execute on function public.submit_quotation(uuid,jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
