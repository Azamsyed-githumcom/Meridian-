-- 011_dashboard_fixes.sql
-- Additive fixes for Buyer & Supplier dashboard workflows:
--   1. Guard accept_quotation against accepting draft pricing.
--   2. Return accurate post-insert payout totals from request_payout.
--   3. Fix buyer/admin notification links across RPCs to match active React routes.
--   4. Normalize any existing stale /buyer/* notification links.

begin;

create or replace function public.accept_quotation(
  p_quotation_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quote public.quotations;
  v_decision text := upper(trim(coalesce(p_status, '')));
  v_pricing jsonb;
  v_order public.orders;
  v_item public.quotation_items;
  v_pricing_item jsonb;
  v_unit_price numeric;
  v_shipping numeric;
  v_tax numeric;
  v_total numeric;
  v_currency text;
  v_position integer := 0;
  v_buyer_id uuid;
  v_buyer_notify uuid;
  v_supplier_name text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if v_decision not in ('ACCEPTED', 'DECLINED') then
    raise exception 'Status must be ACCEPTED or DECLINED.' using errcode = '22023';
  end if;

  select * into v_quote from public.quotations where id = p_quotation_id for update;
  if not found then
    raise exception 'Quotation not found.' using errcode = 'P0002';
  end if;

  if not public.is_admin() then
    if v_quote.supplier_id = auth.uid() then
      raise exception 'Suppliers cannot accept their own quotation.' using errcode = '42501';
    end if;
    if v_quote.buyer_id is distinct from auth.uid()
       and lower(v_quote.buyer_email) <> coalesce(public.current_user_email(), '') then
      raise exception 'You can only respond to your own quotation.' using errcode = '42501';
    end if;
    if v_quote.buyer_id is null then
      update public.quotations
      set buyer_id = auth.uid(), is_guest = false
      where id = p_quotation_id;
      v_quote.buyer_id := auth.uid();
      v_quote.is_guest := false;
    end if;
  end if;

  if v_decision = 'DECLINED' then
    if v_quote.order_id is not null then
      raise exception 'A quotation with an order cannot be declined.' using errcode = '22023';
    end if;
    update public.quotations
    set status = 'DECLINED', lead_status = 'CLOSED', responded_at = now()
    where id = p_quotation_id;
    if v_quote.inquiry_id is not null then
      update public.inquiries set status = 'CLOSED' where id = v_quote.inquiry_id;
    end if;
    if v_quote.supplier_id is not null then
      perform public.notify_user(
        v_quote.supplier_id, 'Quotation declined',
        v_quote.buyer_name || ' declined quotation ' || v_quote.reference || '.',
        'QUOTATION', '/dashboard/quotations'
      );
    end if;
    perform public.notify_admins(
      'Quotation declined',
      v_quote.reference || ' was declined by the buyer.',
      'QUOTATION', '/admin/registered-buyers-quotations'
    );
    perform public.log_activity(
      auth.uid(), 'quotation.declined', 'quotation', v_quote.id::text,
      jsonb_build_object('reference', v_quote.reference)
    );
    return jsonb_build_object(
      'status', 'DECLINED', 'quotationId', v_quote.id,
      'message', 'Quotation ' || v_quote.reference || ' declined.'
    );
  end if;

  if v_quote.order_id is not null then
    select * into v_order from public.orders where id = v_quote.order_id;
    return jsonb_build_object(
      'status', 'ACCEPTED', 'quotationId', v_quote.id, 'orderId', v_order.id,
      'orderNumber', v_order.order_number, 'duplicate', true,
      'message', 'This quotation was already accepted.'
    );
  end if;

  if v_quote.status = 'EXPIRED' or (v_quote.valid_until is not null and v_quote.valid_until < current_date) then
    update public.quotations set status = 'EXPIRED', lead_status = 'CLOSED' where id = p_quotation_id;
    raise exception 'This quotation has expired. Please request a new quote.' using errcode = '22023';
  end if;

  if v_quote.status <> 'QUOTED' or v_quote.pricing is null then
    raise exception 'This quotation is not ready for acceptance.' using errcode = '22023';
  end if;
  v_pricing := v_quote.pricing;
  if coalesce((v_pricing->>'isDraft')::boolean, false) then
    raise exception 'This quotation is still a draft and cannot be accepted yet.' using errcode = '22023';
  end if;
  v_currency := upper(coalesce(nullif(v_pricing->>'currency', ''), v_quote.quoted_currency, 'CAD'));
  v_shipping := coalesce(public.safe_price(v_pricing->>'shipping'), public.safe_price(v_pricing->>'shippingCost'), 0);
  v_tax := coalesce(public.safe_price(v_pricing->>'taxAmount'), public.safe_price(v_pricing->>'tax'), 0);
  v_total := coalesce(public.safe_price(v_pricing->>'total'), v_quote.quoted_price, 0);
  v_unit_price := coalesce(
    public.safe_price(v_pricing->>'unitPrice'),
    case when v_quote.quantity > 0 then round(coalesce(v_quote.quoted_price, 0) / v_quote.quantity, 2) else 0 end
  );

  if v_total = 0 then
    v_total := round(v_unit_price * v_quote.quantity + v_shipping + v_tax, 2);
  end if;

  insert into public.orders (
    quotation_id, buyer_id, supplier_id, product_id, product_name, quantity,
    unit_price, shipping_cost, tax, total, currency, status, payment_status,
    buyer_name, buyer_email, buyer_phone, buyer_company, shipping_address,
    notes, confirmed_at
  )
  values (
    v_quote.id, v_quote.buyer_id, v_quote.supplier_id, v_quote.product_id, v_quote.product_name,
    v_quote.quantity, v_unit_price, v_shipping, v_tax, v_total, v_currency, 'PENDING', 'UNPAID',
    v_quote.buyer_name, v_quote.buyer_email, v_quote.buyer_phone, v_quote.buyer_company,
    jsonb_build_object(
      'recipient', v_quote.buyer_name,
      'phone', v_quote.buyer_phone,
      'destination', v_quote.destination,
      'country', v_quote.country
    ),
    nullif(trim(coalesce(v_pricing->>'notes', '')), ''),
    null
  )
  returning * into v_order;

  for v_item in
    select * from public.quotation_items where quotation_id = p_quotation_id order by position, created_at
  loop
    v_pricing_item := null;
    select value into v_pricing_item
    from jsonb_array_elements(coalesce(v_pricing->'items', '[]'::jsonb))
    where value->>'itemId' = v_item.id::text
    limit 1;

    v_unit_price := coalesce(
      public.safe_price(v_pricing_item->>'unitPrice'),
      case when v_quote.quantity > 0 then round(coalesce(v_quote.quoted_price, 0) / v_quote.quantity, 2) else 0 end
    );
    v_position := v_position + 1;

    insert into public.order_items (
      order_id, product_id, part_number, product_name, quantity, unit_price, line_total, position
    )
    values (
      v_order.id, v_item.product_id, v_item.part_number, v_item.product_name,
      v_item.quantity, v_unit_price, round(v_unit_price * v_item.quantity, 2), v_position
    );
  end loop;

  if v_position = 0 then
    insert into public.order_items (
      order_id, product_id, product_name, quantity, unit_price, line_total, position
    )
    values (
      v_order.id, v_quote.product_id, coalesce(nullif(v_quote.product_name, ''), 'Sourcing request'),
      v_quote.quantity, coalesce(v_order.unit_price, 0), round(coalesce(v_order.unit_price, 0) * v_quote.quantity, 2), 1
    );
  end if;

  insert into public.order_events (order_id, status, payment_status, note, actor_id)
  values (v_order.id, 'PENDING', 'UNPAID', 'Order created from quotation ' || v_quote.reference || '.', auth.uid());

  update public.quotations
  set status = 'ACCEPTED', lead_status = 'CLOSED', order_id = v_order.id, responded_at = now()
  where id = p_quotation_id;

  if v_quote.inquiry_id is not null then
    update public.inquiries set status = 'REPLIED' where id = v_quote.inquiry_id;
  end if;

  select company_name into v_supplier_name from public.suppliers where user_id = v_quote.supplier_id;
  v_buyer_notify := coalesce(v_quote.buyer_id, public.user_id_for_email(v_quote.buyer_email));

  perform public.notify_user(
    v_quote.supplier_id, 'Quotation accepted',
    v_quote.buyer_name || ' accepted ' || v_quote.reference || '. Order ' || v_order.order_number || ' was created.',
    'ORDER', '/dashboard/orders/' || v_order.id::text
  );
  perform public.notify_user(
    v_buyer_notify, 'Order created',
    'Order ' || v_order.order_number || ' was created for ' || coalesce(v_supplier_name, 'the supplier') || '.',
    'ORDER', '/account/orders'
  );
  perform public.notify_admins(
    'Quotation accepted',
    v_quote.reference || ' was accepted. Order ' || v_order.order_number || ' created.',
    'ORDER', '/admin/orders'
  );
  perform public.log_activity(
    auth.uid(), 'quotation.accepted', 'quotation', v_quote.id::text,
    jsonb_build_object('reference', v_quote.reference, 'order_id', v_order.id, 'order_number', v_order.order_number)
  );

  return jsonb_build_object(
    'status', 'ACCEPTED',
    'quotationId', v_quote.id,
    'reference', v_quote.reference,
    'orderId', v_order.id,
    'orderNumber', v_order.order_number,
    'message', 'Order ' || v_order.order_number || ' created.'
  );
end;
$$;

create or replace function public.request_payout(
  p_amount numeric,
  p_method text default 'Bank Transfer',
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_amount numeric := round(coalesce(p_amount, 0), 2);
  v_gross numeric;
  v_net numeric;
  v_reserved numeric;
  v_available numeric;
  v_payout public.supplier_payouts;
begin
  if auth.uid() is null or not public.is_supplier() then
    raise exception 'Supplier access required.' using errcode = '42501';
  end if;
  if v_amount <= 0 then
    raise exception 'Payout amount must be greater than zero.' using errcode = '22023';
  end if;

  select coalesce(sum(total), 0) into v_gross
  from public.orders
  where supplier_id = auth.uid()
    and status <> 'CANCELLED'
    and payment_status = 'PAID';

  v_net := round(v_gross * 0.92, 2);

  select coalesce(sum(amount), 0) into v_reserved
  from public.supplier_payouts
  where supplier_id = auth.uid() and status in ('PENDING', 'PROCESSING', 'PAID');

  v_available := greatest(0, round(v_net - v_reserved, 2));

  if v_amount > v_available then
    raise exception 'Requested amount exceeds your available balance of %.', v_available using errcode = '22023';
  end if;

  insert into public.supplier_payouts (supplier_id, amount, method, note)
  values (auth.uid(), v_amount, coalesce(nullif(trim(p_method), ''), 'Bank Transfer'), trim(coalesce(p_note, '')))
  returning * into v_payout;

  v_reserved := round(v_reserved + v_amount, 2);
  v_available := greatest(0, round(v_net - v_reserved, 2));

  perform public.notify_admins(
    'Payout requested',
    'A payout of ' || v_amount::text || ' was requested.',
    'PAYOUT', '/admin/suppliers'
  );
  perform public.log_activity(
    auth.uid(), 'payout.requested', 'payout', v_payout.id::text,
    jsonb_build_object('amount', v_amount, 'reference', v_payout.reference)
  );

  return jsonb_build_object(
    'payout', to_jsonb(v_payout),
    'summary', jsonb_build_object(
      'grossRevenue', v_gross,
      'platformFeeRate', 0.08,
      'netEarnings', v_net,
      'pendingPayouts', v_reserved,
      'availableBalance', v_available
    )
  );
end;
$$;

create or replace function public.create_quotation(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payload jsonb := coalesce(p_payload, '{}'::jsonb);
  v_items jsonb := coalesce(p_payload->'items', '[]'::jsonb);
  v_item jsonb;
  v_buyer_id uuid;
  v_name text;
  v_email text;
  v_phone text;
  v_company text;
  v_message text;
  v_product_id text;
  v_product_name text;
  v_category text;
  v_supplier_id uuid;
  v_supplier_input text;
  v_submission_id text;
  v_first_name text;
  v_total_qty integer := 0;
  v_item_count integer := 0;
  v_position integer := 0;
  v_item_name text;
  v_item_qty integer;
  v_item_price numeric;
  v_quote_id uuid;
  v_ref text;
  v_created_at timestamptz;
  v_conv_id uuid;
  v_existing_id uuid;
  v_existing_ref text;
  v_key text;
begin
  if jsonb_typeof(v_payload) <> 'object' then
    raise exception 'Invalid request payload.' using errcode = '22023';
  end if;

  if jsonb_typeof(v_items) <> 'array' then
    v_items := '[]'::jsonb;
  end if;

  v_name := trim(coalesce(v_payload->>'buyerName', ''));
  v_email := lower(trim(coalesce(v_payload->>'buyerEmail', '')));
  v_phone := trim(coalesce(v_payload->>'buyerPhone', ''));
  v_company := trim(coalesce(v_payload->>'buyerCompany', ''));
  v_message := trim(coalesce(v_payload->>'message', ''));
  v_product_id := nullif(trim(coalesce(v_payload->>'productId', '')), '');
  v_product_name := trim(coalesce(v_payload->>'productName', ''));
  v_category := trim(coalesce(v_payload->>'category', ''));
  v_submission_id := nullif(trim(coalesce(v_payload->>'submissionId', '')), '');

  if v_message = '' and jsonb_array_length(v_items) = 0 then
    raise exception 'Please describe the parts you need.' using errcode = '22023';
  end if;
  if v_name = '' then
    raise exception 'Name is required.' using errcode = '22023';
  end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'A valid email address is required.' using errcode = '22023';
  end if;

  select id into v_buyer_id
  from public.profiles
  where id = auth.uid() and role = 'BUYER' and active = true;

  if v_product_id is not null and v_product_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select p.supplier_id, p.name, c.name
      into v_supplier_id, v_product_name, v_category
    from public.products p
    join public.categories c on c.id = p.category_id
    where p.id::text = v_product_id
      and p.status = 'APPROVED'
      and p.is_published = true
    limit 1;
  end if;

  v_supplier_input := nullif(trim(coalesce(v_payload->>'supplierId', '')), '');
  if v_supplier_id is null and v_supplier_input is not null then
    select s.user_id into v_supplier_id
    from public.suppliers s
    join public.profiles pr on pr.id = s.user_id and pr.active = true
    where s.id::text = v_supplier_input or s.user_id::text = v_supplier_input
    limit 1;
  end if;

  if v_submission_id is not null then
    select q.id, q.reference into v_existing_id, v_existing_ref
    from public.quotations q
    where q.submission_id = v_submission_id
      and q.buyer_id is not distinct from v_buyer_id
      and (v_buyer_id is not null or lower(q.buyer_email) = v_email)
    limit 1;
    if v_existing_id is not null then
      return jsonb_build_object(
        'status', 'ok',
        'duplicate', true,
        'quotationId', v_existing_id,
        'reference', v_existing_ref,
        'message', 'This quotation request was already received.'
      );
    end if;
  end if;

  if jsonb_array_length(v_items) = 0 then
    v_items := jsonb_build_array(
      jsonb_build_object(
        'productId', v_product_id,
        'productName', coalesce(nullif(v_product_name, ''), nullif(v_message, ''), 'Sourcing request'),
        'quantity', public.safe_int(v_payload->>'quantity', 1),
        'targetPrice', v_payload->>'targetPrice'
      )
    );
  end if;

  for v_item in select value from jsonb_array_elements(v_items)
  loop
    v_item_name := coalesce(
      nullif(trim(coalesce(v_item->>'productName', '')), ''),
      nullif(trim(coalesce(v_item->>'name', '')), ''),
      'Sourcing request'
    );
    v_item_qty := greatest(1, public.safe_int(v_item->>'quantity', 1));
    v_total_qty := v_total_qty + v_item_qty;
    v_item_count := v_item_count + 1;
    if v_first_name is null then
      v_first_name := v_item_name;
    end if;
  end loop;

  if v_item_count = 0 then
    raise exception 'At least one requested item is required.' using errcode = '22023';
  end if;

  insert into public.quotations (
    buyer_id, supplier_id, submission_id, product_id, product_name, category, quantity,
    target_price, destination, country, message, buyer_name, buyer_email, buyer_phone,
    buyer_company, is_guest
  )
  values (
    v_buyer_id, v_supplier_id, v_submission_id, v_product_id, coalesce(nullif(v_product_name, ''), v_first_name),
    v_category, v_total_qty, public.safe_price(v_payload->>'targetPrice'),
    trim(coalesce(v_payload->>'deliveryLocation', v_payload->>'destination', '')),
    trim(coalesce(v_payload->>'country', '')),
    v_message, v_name, v_email, v_phone, v_company, (v_buyer_id is null)
  )
  returning id, reference, created_at into v_quote_id, v_ref, v_created_at;

  for v_item in select value from jsonb_array_elements(v_items)
  loop
    v_position := v_position + 1;
    insert into public.quotation_items (
      quotation_id, product_id, part_number, product_name, quantity, target_price, notes, metadata, position
    )
    values (
      v_quote_id,
      nullif(trim(coalesce(v_item->>'productId', v_product_id, '')), ''),
      nullif(trim(coalesce(v_item->>'partNumber', '')), ''),
      coalesce(nullif(trim(coalesce(v_item->>'productName', v_item->>'name', '')), ''), 'Sourcing request'),
      greatest(1, public.safe_int(v_item->>'quantity', 1)),
      public.safe_price(v_item->>'targetPrice'),
      nullif(trim(coalesce(v_item->>'notes', '')), ''),
      v_item,
      v_position
    );
  end loop;

  if v_supplier_id is not null then
    v_conv_id := public.ensure_quotation_conversation(
      v_quote_id, v_supplier_id, coalesce(nullif(v_product_name, ''), v_first_name),
      v_buyer_id, v_name, v_email, v_message
    );
    perform public.notify_user(
      v_supplier_id,
      'New quotation request',
      v_name || ' requested ' || v_item_count::text || ' item(s) (' || v_ref || ').',
      'QUOTATION',
      '/dashboard/quotations'
    );
  end if;

  if v_buyer_id is not null then
    perform public.notify_user(
      v_buyer_id,
      'Quotation request received',
      'Your request ' || v_ref || ' has been submitted.',
      'QUOTATION',
      '/account/quotations'
    );
  end if;

  perform public.notify_admins(
    'New quotation request',
    v_name || ' submitted ' || v_item_count::text || ' item(s) (' || v_ref || ').',
    'QUOTATION',
    '/admin/registered-buyers-quotations'
  );

  perform public.log_activity(
    v_buyer_id, 'quotation.created', 'quotation', v_quote_id::text,
    jsonb_build_object('reference', v_ref, 'email', v_email, 'items', v_item_count)
  );

  return jsonb_build_object(
    'status', 'ok',
    'duplicate', false,
    'quotationId', v_quote_id,
    'conversationId', v_conv_id,
    'reference', v_ref,
    'itemCount', v_item_count,
    'totalQuantity', v_total_qty,
    'createdAt', v_created_at,
    'message', 'Quotation request ' || v_ref || ' received.'
  );
end;
$$;

create or replace function public.update_order_status(
  p_order_id uuid,
  p_status text,
  p_note text default null,
  p_tracking text default null,
  p_carrier text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_status text := upper(trim(coalesce(p_status, '')));
  v_note text := trim(coalesce(p_note, ''));
  v_allowed boolean := false;
  v_buyer uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if v_status not in ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED') then
    raise exception 'Invalid order status.' using errcode = '22023';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;

  if public.is_admin() then
    v_allowed := true;
  elsif v_order.supplier_id = auth.uid() then
    v_allowed :=
      (v_order.status = 'PENDING' and v_status = 'CONFIRMED')
      or (v_order.status = 'CONFIRMED' and v_status = 'PROCESSING')
      or (v_order.status = 'PROCESSING' and v_status = 'SHIPPED')
      or (v_order.status = 'SHIPPED' and v_status = 'DELIVERED');
  end if;

  if not v_allowed then
    raise exception 'You cannot change this order from % to %.', v_order.status, v_status using errcode = '42501';
  end if;

  update public.orders
  set status = v_status,
      confirmed_at = case when v_status = 'CONFIRMED' then coalesce(confirmed_at, now()) else confirmed_at end,
      shipped_at = case when v_status = 'SHIPPED' then coalesce(shipped_at, now()) else shipped_at end,
      delivered_at = case when v_status = 'DELIVERED' then coalesce(delivered_at, now()) else delivered_at end,
      cancelled_at = case when v_status = 'CANCELLED' then coalesce(cancelled_at, now()) else cancelled_at end,
      tracking_number = coalesce(nullif(trim(p_tracking), ''), tracking_number),
      carrier = coalesce(nullif(trim(p_carrier), ''), carrier)
  where id = p_order_id
  returning * into v_order;

  insert into public.order_events (order_id, status, payment_status, note, actor_id)
  values (v_order.id, v_order.status, v_order.payment_status, v_note, auth.uid());

  v_buyer := coalesce(v_order.buyer_id, public.user_id_for_email(v_order.buyer_email));

  if public.is_admin() then
    if v_order.supplier_id is not null then
      perform public.notify_user(
        v_order.supplier_id, 'Order status updated',
        'Order ' || v_order.order_number || ' is now ' || v_order.status || '.',
        'ORDER', '/dashboard/orders/' || v_order.id::text
      );
    end if;
  else
    perform public.notify_admins(
      'Order status updated',
      'Order ' || v_order.order_number || ' is now ' || v_order.status || '.',
      'ORDER', '/admin/orders'
    );
  end if;

  perform public.notify_user(
    v_buyer, 'Order status updated',
    'Order ' || v_order.order_number || ' is now ' || v_order.status || '.',
    'ORDER', '/account/orders'
  );

  perform public.log_activity(
    auth.uid(), 'order.status_updated', 'order', v_order.id::text,
    jsonb_build_object('status', v_order.status, 'note', nullif(v_note, ''))
  );
  return v_order;
end;
$$;

create or replace function public.update_order_payment(
  p_order_id uuid,
  p_payment_status text,
  p_note text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_payment text := upper(trim(coalesce(p_payment_status, '')));
  v_note text := trim(coalesce(p_note, ''));
  v_buyer uuid;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if v_payment not in ('UNPAID', 'PENDING', 'PAID', 'REFUNDED') then
    raise exception 'Invalid payment status.' using errcode = '22023';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;

  update public.orders set payment_status = v_payment where id = p_order_id returning * into v_order;

  insert into public.order_events (order_id, status, payment_status, note, actor_id)
  values (v_order.id, v_order.status, v_order.payment_status,
    coalesce(nullif(v_note, ''), 'Payment status updated to ' || v_payment || '.'), auth.uid());

  v_buyer := coalesce(v_order.buyer_id, public.user_id_for_email(v_order.buyer_email));
  perform public.notify_user(
    v_buyer, 'Payment status updated',
    'Payment for order ' || v_order.order_number || ' is now ' || v_payment || '.',
    'ORDER', '/account/orders'
  );
  if v_order.supplier_id is not null then
    perform public.notify_user(
      v_order.supplier_id, 'Payment status updated',
      'Payment for order ' || v_order.order_number || ' is now ' || v_payment || '.',
      'ORDER', '/dashboard/orders/' || v_order.id::text
    );
  end if;
  perform public.log_activity(
    auth.uid(), 'order.payment_updated', 'order', v_order.id::text,
    jsonb_build_object('payment_status', v_payment, 'note', nullif(v_note, ''))
  );
  return v_order;
end;
$$;

create or replace function public.reply_conversation(
  p_conversation_id uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conv public.conversations;
  v_body text := trim(coalesce(p_body, ''));
  v_name text;
  v_message_id uuid;
  v_buyer uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if v_body = '' then
    raise exception 'Message cannot be empty.' using errcode = '22023';
  end if;
  if char_length(v_body) > 4000 then
    raise exception 'Message is too long.' using errcode = '22023';
  end if;

  select * into v_conv from public.conversations where id = p_conversation_id for update;
  if not found then
    raise exception 'Conversation not found.' using errcode = 'P0002';
  end if;
  if v_conv.supplier_id <> auth.uid() and not public.is_admin() then
    raise exception 'Not allowed to reply to this conversation.' using errcode = '42501';
  end if;

  select name into v_name from public.profiles where id = auth.uid();

  insert into public.messages (conversation_id, sender_id, sender_role, sender_name, body, read)
  values (p_conversation_id, auth.uid(), 'SUPPLIER', coalesce(v_name, 'Supplier'), v_body, true)
  returning id into v_message_id;

  update public.conversations
  set last_message = v_body,
      last_message_at = now(),
      unread_for_buyer = unread_for_buyer + 1,
      unread_for_supplier = 0
  where id = p_conversation_id;

  v_buyer := coalesce(v_conv.buyer_id, public.user_id_for_email(v_conv.buyer_email));
  perform public.notify_user(
    v_buyer, 'New supplier message',
    'You have a new reply about ' || coalesce(nullif(v_conv.subject, ''), 'your sourcing request') || '.',
    'MESSAGE', '/account/inquiries'
  );
  perform public.log_activity(
    auth.uid(), 'conversation.replied', 'conversation', v_conv.id::text, '{}'::jsonb
  );
  return v_message_id;
end;
$$;

create or replace function public.supplier_respond_quotation(
  p_quotation_id uuid,
  p_quoted_price numeric,
  p_lead_time text,
  p_availability text default null,
  p_valid_until date default null,
  p_message text default null
)
returns public.quotations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quote public.quotations;
  v_conv_id uuid;
  v_buyer uuid;
  v_name text;
  v_body text := trim(coalesce(p_message, ''));
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if not public.is_supplier() then
    raise exception 'Only suppliers can respond to quotations.' using errcode = '42501';
  end if;
  if coalesce(p_quoted_price, 0) <= 0 then
    raise exception 'Enter a valid unit price.' using errcode = '22023';
  end if;
  if char_length(trim(coalesce(p_lead_time, ''))) = 0 then
    raise exception 'Lead time is required.' using errcode = '22023';
  end if;

  select * into v_quote from public.quotations where id = p_quotation_id for update;
  if not found then
    raise exception 'Quotation not found.' using errcode = 'P0002';
  end if;
  if v_quote.supplier_id is distinct from auth.uid() then
    raise exception 'You can only respond to your own quotation requests.' using errcode = '42501';
  end if;
  if v_quote.status not in ('SUBMITTED', 'UNDER_REVIEW', 'QUOTED') then
    raise exception 'This quotation can no longer be updated.' using errcode = '22023';
  end if;

  update public.quotations
  set quoted_price = round(p_quoted_price, 2),
      quoted_currency = coalesce(nullif(quoted_currency, ''), 'CAD'),
      lead_time = trim(p_lead_time),
      quoted_availability = coalesce(nullif(trim(coalesce(p_availability, '')), ''), 'Available on request'),
      valid_until = coalesce(p_valid_until, valid_until),
      supplier_note = nullif(v_body, ''),
      status = 'QUOTED',
      lead_status = 'QUOTED',
      responded_at = now(),
      quoted_by = 'SUPPLIER',
      admin_decision = null,
      admin_decision_at = null,
      rejection_reason = null
  where id = p_quotation_id
  returning * into v_quote;

  select name into v_name from public.profiles where id = auth.uid();
  select id into v_conv_id from public.conversations
  where quotation_id = p_quotation_id and supplier_id = auth.uid()
  limit 1;
  if v_conv_id is not null then
    v_body := coalesce(nullif(v_body, ''), 'Quotation sent: ' || p_quoted_price::text || ' per unit, ' || trim(p_lead_time) || '.');
    insert into public.messages (conversation_id, sender_id, sender_role, sender_name, body, read)
    values (v_conv_id, auth.uid(), 'SUPPLIER', coalesce(v_name, 'Supplier'), v_body, true);
    update public.conversations
    set last_message = v_body, last_message_at = now(),
        unread_for_buyer = unread_for_buyer + 1, unread_for_supplier = 0
    where id = v_conv_id;
  end if;

  v_buyer := coalesce(v_quote.buyer_id, public.user_id_for_email(v_quote.buyer_email));
  perform public.notify_user(
    v_buyer, 'Quotation ready',
    v_quote.reference || ' from your supplier is ready for review.',
    'QUOTATION', '/account/quotations'
  );
  perform public.notify_admins(
    'Supplier responded to RFQ',
    coalesce(v_name, 'A supplier') || ' responded to ' || v_quote.reference || '.',
    'QUOTATION', '/admin/registered-buyers-quotations'
  );
  perform public.log_activity(
    auth.uid(), 'quotation.responded', 'quotation', v_quote.id::text,
    jsonb_build_object('reference', v_quote.reference, 'quotedPrice', v_quote.quoted_price)
  );
  return v_quote;
end;
$$;

create or replace function public.supplier_update_quotation_status(
  p_quotation_id uuid,
  p_status text
)
returns public.quotations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quote public.quotations;
  v_status text := upper(trim(coalesce(p_status, '')));
  v_buyer uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if v_status not in ('ACCEPTED', 'DECLINED') then
    raise exception 'Choose accepted or declined.' using errcode = '22023';
  end if;
  select * into v_quote from public.quotations where id = p_quotation_id for update;
  if not found then
    raise exception 'Quotation not found.' using errcode = 'P0002';
  end if;
  if v_quote.supplier_id is distinct from auth.uid() then
    raise exception 'You can only update your own quotation requests.' using errcode = '42501';
  end if;
  if v_quote.status not in ('SUBMITTED', 'UNDER_REVIEW', 'QUOTED') then
    raise exception 'Only open quotations can be updated.' using errcode = '22023';
  end if;

  update public.quotations
  set status = v_status, responded_at = coalesce(responded_at, now())
  where id = p_quotation_id
  returning * into v_quote;

  v_buyer := coalesce(v_quote.buyer_id, public.user_id_for_email(v_quote.buyer_email));
  perform public.notify_user(
    v_buyer, 'Quotation updated',
    'Quotation ' || v_quote.reference || ' was marked ' || lower(v_status) || '.',
    'QUOTATION', '/account/quotations'
  );
  return v_quote;
end;
$$;

-- Normalize existing stale buyer notification links to active /account/* routes.
update public.notifications
set link = case
  when link like '/buyer/quotations%' then '/account/quotations'
  when link like '/buyer/orders%' then '/account/orders'
  when link like '/buyer/messages%' then '/account/inquiries'
  else link
end
where link like '/buyer/%';

commit;
