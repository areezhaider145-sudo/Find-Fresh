-- FIND FRESH customer account and cross-device order tracking support.
-- Applied to Supabase project mfpnjwurakosokllwkhl.
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS username text;
DROP INDEX IF EXISTS public.customers_username_unique;
CREATE INDEX IF NOT EXISTS customers_username_lookup ON public.customers (lower(username)) WHERE username IS NOT NULL;

-- Checkout requires an authenticated Supabase user. The customer's auth user_id
-- owns their orders; this is what makes order history available on other devices.
CREATE OR REPLACE FUNCTION public.place_store_order(p_customer jsonb, p_items jsonb, p_notes text DEFAULT NULL::text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
declare
 v_customer_id uuid; v_order_id uuid; v_order_number text;
 v_subtotal numeric(10,2):=0; v_item jsonb; v_product public.products%rowtype;
 v_qty integer; v_delivery_fee numeric(10,2):=0; v_existing_user uuid;
 v_uid uuid:=auth.uid(); v_username text:=left(trim(coalesce(p_customer->>'username','')),40);
begin
 if v_uid is null then raise exception 'Please create an account or sign in before ordering.'; end if;
 if jsonb_typeof(p_customer)<>'object' or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>30 then raise exception 'Invalid checkout details.'; end if;
 if length(trim(coalesce(p_customer->>'full_name','')))<2 or length(trim(coalesce(p_customer->>'phone','')))<7 or length(trim(coalesce(p_customer->>'address','')))<5 or length(trim(coalesce(p_customer->>'city','')))<2 then raise exception 'Please provide your name, valid phone, delivery address, and city.'; end if;
 select id,user_id into v_customer_id,v_existing_user from public.customers where phone=trim(p_customer->>'phone') for update;
 if v_customer_id is not null and v_existing_user is not null and v_existing_user<>v_uid then raise exception 'This phone number is already linked to another customer account. Please contact the store.'; end if;
 if v_customer_id is null then select id,user_id into v_customer_id,v_existing_user from public.customers where user_id=v_uid for update; end if;
 if v_customer_id is null then
  insert into public.customers(username,full_name,phone,email,address,city,user_id)
  values(nullif(v_username,''),trim(p_customer->>'full_name'),trim(p_customer->>'phone'),nullif(trim(coalesce(p_customer->>'email','')),''),trim(p_customer->>'address'),trim(p_customer->>'city'),v_uid)
  returning id into v_customer_id;
 else
  update public.customers set username=nullif(v_username,''),full_name=trim(p_customer->>'full_name'),phone=trim(p_customer->>'phone'),email=nullif(trim(coalesce(p_customer->>'email','')),''),address=trim(p_customer->>'address'),city=trim(p_customer->>'city'),user_id=v_uid,updated_at=now() where id=v_customer_id;
 end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
  if v_item->>'product_id' is null or v_item->>'quantity' is null then raise exception 'Invalid item.'; end if;
  v_qty:=(v_item->>'quantity')::integer; if v_qty<1 or v_qty>100 then raise exception 'Invalid product quantity.'; end if;
  select * into v_product from public.products where id=(v_item->>'product_id')::uuid and active=true for update;
  if not found then raise exception 'A product in your bag is no longer available.'; end if;
  if v_product.stock<v_qty then raise exception 'Not enough stock for %. Available: %.',v_product.name,v_product.stock; end if;
  v_subtotal:=v_subtotal+(v_product.price*v_qty);
 end loop;
 v_order_number:='FF-'||to_char(now() at time zone 'UTC','YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
 insert into public.orders(order_number,customer_id,status,payment_method,payment_status,subtotal,delivery_fee,total,notes)
 values(v_order_number,v_customer_id,'pending','cash_on_delivery','pending',v_subtotal,v_delivery_fee,v_subtotal+v_delivery_fee,nullif(trim(coalesce(p_notes,'')),'')) returning id into v_order_id;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer; select * into v_product from public.products where id=(v_item->>'product_id')::uuid for update;
  update public.products set stock=stock-v_qty,updated_at=now() where id=v_product.id;
  insert into public.order_items(order_id,product_id,product_name,unit_price,quantity,line_total) values(v_order_id,v_product.id,v_product.name,v_product.price,v_qty,v_product.price*v_qty);
 end loop;
 return jsonb_build_object('order_id',v_order_id,'order_number',v_order_number,'total',v_subtotal+v_delivery_fee);
end;
$function$;
REVOKE ALL ON FUNCTION public.place_store_order(jsonb,jsonb,text) FROM public;
GRANT EXECUTE ON FUNCTION public.place_store_order(jsonb,jsonb,text) TO authenticated;
