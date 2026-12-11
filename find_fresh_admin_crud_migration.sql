-- FIND FRESH: admin CRUD permissions and safe order deletion.
-- This migration has already been applied to the connected Supabase project.

-- Customer CRUD: only authenticated users present in public.admin_users.
drop policy if exists "Admins can update customers" on public.customers;
create policy "Admins can update customers" on public.customers
for update to authenticated
using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

drop policy if exists "Admins can delete customers" on public.customers;
create policy "Admins can delete customers" on public.customers
for delete to authenticated
using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

drop policy if exists "Admins can insert customers" on public.customers;
create policy "Admins can insert customers" on public.customers
for insert to authenticated
with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

-- Order deletion restores stock before cascading its order_items.
drop policy if exists "Admins can delete orders" on public.orders;
create policy "Admins can delete orders" on public.orders
for delete to authenticated
using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create or replace function public.admin_delete_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.admin_users where user_id = (select auth.uid())) then
    raise exception 'Admin access required.';
  end if;
  if not exists (select 1 from public.orders where id = p_order_id) then
    raise exception 'Order not found.';
  end if;
  update public.products p
  set stock = p.stock + item_totals.quantity, updated_at = now()
  from (
    select product_id, sum(quantity)::integer as quantity
    from public.order_items
    where order_id = p_order_id and product_id is not null
    group by product_id
  ) item_totals
  where p.id = item_totals.product_id;
  delete from public.orders where id = p_order_id;
end;
$$;
revoke all on function public.admin_delete_order(uuid) from public;
grant execute on function public.admin_delete_order(uuid) to authenticated;
