begin;
create or replace function public.is_rani_admin() returns boolean
language sql stable security invoker set search_path = ''
as $$ select auth.uid() = 'e11e2f68-87bf-43c8-8384-317d78c3c9d7'::uuid $$;
revoke all on function public.is_rani_admin() from public;
grant execute on function public.is_rani_admin() to anon, authenticated;

alter table public.quotation_requests add column if not exists internal_notes text;
grant update (status, internal_notes, updated_at, customer_name, company_name, email, destination_port, notes) on public.quotation_requests to authenticated;
drop policy if exists "Admin can update quotations" on public.quotation_requests;
create policy "Admin can update quotations" on public.quotation_requests for update to authenticated
  using (public.is_rani_admin()) with check (public.is_rani_admin());
alter table public.quotation_requests drop constraint if exists quotation_internal_notes_length;
alter table public.quotation_requests add constraint quotation_internal_notes_length
  check (length(internal_notes) <= 10000) not valid;

alter table public.products
  add column if not exists sku text,
  add column if not exists stock numeric not null default 0,
  add column if not exists sales_method text not null default 'quotation',
  add column if not exists images jsonb not null default '[]'::jsonb,
  add column if not exists minimum_quantity numeric not null default 1,
  add column if not exists export_minimum_quantity numeric not null default 1;
create unique index if not exists products_sku_unique on public.products(sku) where sku is not null;
alter table public.products drop constraint if exists products_sales_method_check;
alter table public.products add constraint products_sales_method_check
  check (sales_method in ('buy','quotation','both'));
alter table public.products drop constraint if exists products_quantity_check;
alter table public.products add constraint products_quantity_check
  check (stock >= 0 and minimum_quantity > 0 and export_minimum_quantity > 0);

-- Cost data must not be readable through public catalogue requests.
revoke select on public.products from anon, authenticated;
grant select (id,created_at,name,category,description,packaging,price,moq,unit,photo_url,
  active,moq_export,available,sku,stock,sales_method,images,minimum_quantity,export_minimum_quantity)
  on public.products to anon, authenticated;

create or replace function public.admin_products() returns setof public.products
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_rani_admin(), false) then
    raise exception 'Administrator required' using errcode = '42501';
  end if;
  return query select * from public.products order by id desc;
end; $$;
revoke all on function public.admin_products() from public;
grant execute on function public.admin_products() to authenticated;

-- Existing bucket is reused; no destructive image operations are granted.
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp']
where id = 'products-image';
notify pgrst, 'reload schema';
commit;
