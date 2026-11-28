-- Boostly production schema. Run once in Supabase → SQL Editor on a fresh project.
-- Ran an older version with no real data? Run supabase/reset.sql first.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, full_name text,
  role text not null default 'user' check (role in ('user','admin')),
  balance numeric(12,2) not null default 0 check (balance >= 0),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name) values (new.id, new.email, left(new.raw_user_meta_data->>'full_name', 80))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.platforms (
  id text primary key, name text not null, link_pattern text not null, example text not null,
  sort int not null default 0, active boolean not null default true
);

create table public.services (
  id bigint generated always as identity primary key,
  platform_id text not null references platforms(id) on delete cascade,
  kind_key text not null, kind_name text not null, unit text not null, tier_name text not null,
  price_per_1000 numeric(10,2) not null check (price_per_1000 >= 0),
  min_qty int not null check (min_qty > 0), max_qty int not null,
  speed text not null default '', start_time text not null default '', refill_days int not null default 0,
  tags text[] not null default '{}', tip text, requires_post boolean not null default false,
  active boolean not null default true, sort int not null default 0,
  check (min_qty <= max_qty)
);

-- Admin-only: which provider service fulfils each of your services (never exposed to customers).
create table public.service_ops (
  service_id bigint primary key references services(id) on delete cascade,
  provider_service_id text not null
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  user_id uuid not null references profiles(id),
  service_id bigint not null references services(id),
  link text not null, quantity int not null check (quantity > 0), charge numeric(12,2) not null,
  status text not null default 'pending' check (status in ('pending','processing','completed','partial','cancelled')),
  start_count int, remains int, refunded numeric(12,2) not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- Admin-only: provider order id, raw provider status, provider errors, internal notes.
create table public.order_ops (
  order_id uuid primary key references orders(id) on delete cascade,
  provider_order_id text, provider_status text, error text, note text,
  forwarded_at timestamptz, synced_at timestamptz
);

create table public.transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id),
  amount numeric(12,2) not null,
  kind text not null check (kind in ('deposit','order','refund','adjustment')),
  note text, order_id uuid references orders(id), actor uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table public.tickets (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id),
  order_public_id text,
  message text not null check (char_length(message) between 1 and 2000),
  status text not null default 'open' check (status in ('open','closed')),
  admin_reply text,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id bigint generated always as identity primary key,
  title text not null, body text not null, published boolean not null default true,
  created_at timestamptz not null default now()
);

create index on orders (user_id, created_at desc);
create index on orders (created_at desc);
create index on orders (status) where status in ('pending','processing');
create index on transactions (user_id, created_at desc);
create index on services (platform_id);
create index on tickets (user_id, created_at desc);
create index on tickets (status);

-- Row Level Security
alter table profiles enable row level security;
alter table platforms enable row level security;
alter table services enable row level security;
alter table service_ops enable row level security;
alter table orders enable row level security;
alter table order_ops enable row level security;
alter table transactions enable row level security;
alter table tickets enable row level security;
alter table announcements enable row level security;

create policy profiles_read on profiles for select using (id = auth.uid() or is_admin());
create policy platforms_read on platforms for select using (active or is_admin());
create policy platforms_admin on platforms for all using (is_admin()) with check (is_admin());
create policy services_read on services for select using (active or is_admin());
create policy services_admin on services for all using (is_admin()) with check (is_admin());
create policy service_ops_admin on service_ops for all using (is_admin()) with check (is_admin());
create policy orders_read on orders for select using (user_id = auth.uid() or is_admin());
create policy order_ops_admin on order_ops for all using (is_admin()) with check (is_admin());
create policy transactions_read on transactions for select using (user_id = auth.uid() or is_admin());
create policy tickets_read on tickets for select using (user_id = auth.uid() or is_admin());
create policy tickets_insert on tickets for insert with check (user_id = auth.uid() and status = 'open' and admin_reply is null);
create policy tickets_admin_update on tickets for update using (is_admin()) with check (is_admin());
create policy announcements_read on announcements for select using (published or is_admin());
create policy announcements_admin on announcements for all using (is_admin()) with check (is_admin());

-- Defense in depth: money and orders can only change through the functions below.
revoke insert, update, delete on profiles, orders, transactions from anon, authenticated;
revoke all on profiles, orders, transactions, tickets, order_ops, service_ops from anon;

-- Functions
create or replace function public.update_my_profile(p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  update profiles set full_name = left(trim(p_name), 80) where id = auth.uid();
end $$;

create or replace function public.admin_set_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if p_role not in ('user','admin') then raise exception 'Invalid role'; end if;
  if p_user = auth.uid() then raise exception 'You can’t change your own role'; end if;
  update profiles set role = p_role where id = p_user;
end $$;

-- Internal helper: credits the customer up to a target refund total. Idempotent through orders.refunded.
create or replace function public.apply_refund(o orders, want numeric, actor uuid) returns numeric
language plpgsql security definer set search_path = public as $$
begin
  if want > o.refunded then
    update profiles set balance = balance + (want - o.refunded) where id = o.user_id;
    insert into transactions (user_id, amount, kind, note, order_id, actor)
      values (o.user_id, want - o.refunded, 'refund', 'Refund ' || o.public_id, o.id, actor);
    return want;
  end if;
  return o.refunded;
end $$;

create or replace function public.place_order(p_service bigint, p_link text, p_qty int) returns orders
language plpgsql security definer set search_path = public as $$
declare s services; u profiles; o orders; c numeric(12,2); pat text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into s from services where id = p_service and active;
  if not found then raise exception 'Service unavailable'; end if;
  if p_qty < s.min_qty or p_qty > s.max_qty then raise exception 'Quantity must be between % and %', s.min_qty, s.max_qty; end if;
  if length(p_link) > 500 then raise exception 'Link is too long'; end if;
  select link_pattern into pat from platforms where id = s.platform_id and active;
  if pat is null then raise exception 'Service unavailable'; end if;
  if trim(p_link) !~* pat then raise exception 'Link does not match this platform'; end if;
  c := round(p_qty::numeric / 1000 * s.price_per_1000, 2);
  select * into u from profiles where id = auth.uid() for update;
  if u.balance < c then raise exception 'Insufficient balance'; end if;
  update profiles set balance = balance - c where id = u.id;
  insert into orders (public_id, user_id, service_id, link, quantity, charge)
    values ('BL' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)), u.id, s.id, trim(p_link), p_qty, c)
    returning * into o;
  insert into transactions (user_id, amount, kind, note, order_id) values (u.id, -c, 'order', 'Order ' || o.public_id, o.id);
  return o;
end $$;

create or replace function public.admin_set_order_status(p_order uuid, p_status text, p_note text default null, p_remains int default null) returns void
language plpgsql security definer set search_path = public as $$
declare o orders; want numeric(12,2);
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if p_status not in ('pending','processing','completed','partial','cancelled') then raise exception 'Invalid status'; end if;
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'Order not found'; end if;
  if o.status = 'cancelled' and p_status <> 'cancelled' then raise exception 'Cancelled orders are final'; end if;
  if p_status = 'cancelled' then
    want := o.charge;
  elsif p_status = 'partial' then
    if p_remains is null or p_remains < 0 or p_remains > o.quantity then
      raise exception 'Enter how many are remaining (0 to %)', o.quantity;
    end if;
    want := round(o.charge * p_remains::numeric / o.quantity, 2);
  else
    want := o.refunded;
  end if;
  update orders set status = p_status, refunded = apply_refund(o, want, auth.uid()),
    remains = case when p_status = 'partial' then p_remains else remains end, updated_at = now()
  where id = p_order;
  if p_note is not null and length(trim(p_note)) > 0 then
    insert into order_ops (order_id, note) values (p_order, trim(p_note))
    on conflict (order_id) do update set note = excluded.note;
  end if;
end $$;

-- Called only by the server with the service role key (provider status sync).
create or replace function public.system_apply_provider_status(p_order uuid, p_status text, p_provider_status text, p_start int, p_remains int) returns void
language plpgsql security definer set search_path = public as $$
declare o orders; want numeric(12,2);
begin
  select * into o from orders where id = p_order for update;
  if not found or o.status = 'cancelled' then return; end if;
  if o.status = 'completed' and p_status in ('pending','processing') then return; end if;
  if p_status = 'cancelled' then
    want := o.charge;
  elsif p_status = 'partial' and p_remains is not null then
    want := round(o.charge * least(greatest(p_remains, 0), o.quantity)::numeric / o.quantity, 2);
  else
    want := o.refunded;
  end if;
  update orders set status = p_status, start_count = coalesce(p_start, start_count), remains = coalesce(p_remains, remains),
    refunded = apply_refund(o, want, null), updated_at = now()
  where id = p_order;
  insert into order_ops (order_id, provider_status, synced_at) values (p_order, p_provider_status, now())
  on conflict (order_id) do update set provider_status = excluded.provider_status, synced_at = excluded.synced_at;
end $$;

create or replace function public.admin_adjust_balance(p_user uuid, p_amount numeric, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare b numeric;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if p_amount = 0 then raise exception 'Enter an amount'; end if;
  select balance into b from profiles where id = p_user for update;
  if not found then raise exception 'User not found'; end if;
  if b + p_amount < 0 then raise exception 'Balance can’t go below zero'; end if;
  update profiles set balance = balance + p_amount where id = p_user;
  insert into transactions (user_id, amount, kind, note, actor)
    values (p_user, p_amount, case when p_amount > 0 then 'deposit' else 'adjustment' end, coalesce(nullif(trim(p_note), ''), 'Admin adjustment'), auth.uid());
end $$;

create or replace function public.admin_stats() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  return json_build_object(
    'users', (select count(*) from profiles),
    'orders', (select count(*) from orders),
    'pending', (select count(*) from orders where status = 'pending'),
    'processing', (select count(*) from orders where status = 'processing'),
    'revenue', (select coalesce(sum(charge - refunded), 0) from orders),
    'today', (select coalesce(sum(charge - refunded), 0) from orders where created_at >= date_trunc('day', now())),
    'open_tickets', (select count(*) from tickets where status = 'open'),
    'send_errors', (select count(*) from order_ops where error is not null and provider_order_id is null)
  );
end $$;

revoke all on function place_order(bigint, text, int), admin_set_order_status(uuid, text, text, int),
  admin_adjust_balance(uuid, numeric, text), admin_set_role(uuid, text), update_my_profile(text), admin_stats() from public, anon;
grant execute on function place_order(bigint, text, int), admin_set_order_status(uuid, text, text, int),
  admin_adjust_balance(uuid, numeric, text), admin_set_role(uuid, text), update_my_profile(text), admin_stats() to authenticated;
revoke all on function apply_refund(orders, numeric, uuid) from public, anon, authenticated;
revoke all on function system_apply_provider_status(uuid, text, text, int, int) from public, anon, authenticated;
grant execute on function system_apply_provider_status(uuid, text, text, int, int) to service_role;

-- Profiles for users who signed up before this schema existed.
insert into profiles (id, email, full_name) select id, email, left(raw_user_meta_data->>'full_name', 80) from auth.users on conflict (id) do nothing;

-- Starter catalogue (edit from Admin → Services).
insert into platforms (id, name, link_pattern, example, sort) values
('instagram','Instagram','instagram\.com/[\w.]+','https://instagram.com/yourname',1),
('youtube','YouTube','(youtube\.com|youtu\.be)/','https://youtube.com/watch?v=…',2),
('facebook','Facebook','facebook\.com/','https://facebook.com/yourpage',3),
('telegram','Telegram','t\.me/','https://t.me/yourchannel',4),
('x','X (Twitter)','(x|twitter)\.com/','https://x.com/yourname',5);

insert into services (platform_id,kind_key,kind_name,unit,tier_name,price_per_1000,min_qty,max_qty,speed,start_time,refill_days,tags,tip,requires_post,sort) values
('instagram','followers','Followers','followers','Standard',80,100,100000,'5k/day','0–2 hours',0,'{"Best value"}','Before you order, turn off “Flag for review” in Settings → Follow and invite friends.',false,1),
('instagram','followers','Followers','followers','Stable',118,100,100000,'20k/day','0–1 hour',30,'{}',null,false,2),
('instagram','followers','Followers','followers','Indian profiles',420,100,100000,'2k/day','1–6 hours',30,'{"India"}',null,false,3),
('instagram','likes','Likes','likes','Standard',35,50,50000,'10k/hour','Instant',0,'{"Fastest"}',null,true,1),
('instagram','likes','Likes','likes','Real accounts',160,50,50000,'1k/hour','0–1 hour',30,'{}',null,true,2),
('instagram','views','Reel views','views','Standard',12,100,1000000,'100k/day','Instant',0,'{"Best value"}',null,true,1),
('youtube','subs','Subscribers','subscribers','Standard',900,50,20000,'500/day','0–12 hours',0,'{}',null,false,1),
('youtube','subs','Subscribers','subscribers','Refill guaranteed',1450,50,20000,'300/day','0–24 hours',60,'{}',null,false,2),
('youtube','views','Views','views','Standard',140,500,1000000,'20k/day','0–1 hour',0,'{"Best value"}',null,true,1),
('youtube','views','Views','views','Geo targeted',380,500,1000000,'10k/day','0–6 hours',30,'{}',null,true,2),
('facebook','likes','Page likes','likes','Standard',260,100,50000,'2k/day','0–6 hours',0,'{}',null,false,1),
('facebook','reactions','Post reactions','reactions','Standard',95,50,20000,'5k/day','0–1 hour',0,'{"Best value"}',null,true,1),
('telegram','members','Members','members','Standard',150,100,100000,'10k/day','0–1 hour',0,'{"Best value"}',null,false,1),
('telegram','members','Members','members','Refill guaranteed',290,100,100000,'5k/day','0–2 hours',30,'{}',null,false,2),
('telegram','views','Post views','views','Standard',6,100,1000000,'Instant','Instant',0,'{"Fastest"}',null,true,1),
('x','followers','Followers','followers','Standard',520,100,50000,'1k/day','0–6 hours',0,'{}',null,false,1);

insert into announcements (title, body) values ('Welcome', 'Prices, speeds and refill terms are shown on every service. Contact support from your dashboard if anything looks wrong.');

-- After signing up in the app, make yourself admin:
-- update profiles set role = 'admin' where email = 'you@example.com';
