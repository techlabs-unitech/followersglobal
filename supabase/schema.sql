-- Boostly schema. Run once in Supabase → SQL Editor.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, full_name text,
  role text not null default 'user' check (role in ('user','admin')),
  balance numeric(12,2) not null default 0 check (balance >= 0),
  created_at timestamptz not null default now()
);

create function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name) values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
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
  min_qty int not null, max_qty int not null,
  speed text not null default '', start_time text not null default '', refill_days int not null default 0,
  tags text[] not null default '{}', tip text, requires_post boolean not null default false,
  provider_service_id text, active boolean not null default true, sort int not null default 0,
  check (min_qty <= max_qty)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  user_id uuid not null references profiles(id),
  service_id bigint not null references services(id),
  link text not null, quantity int not null check (quantity > 0), charge numeric(12,2) not null,
  status text not null default 'pending' check (status in ('pending','processing','completed','partial','cancelled')),
  admin_note text, provider_order_id text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table public.transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id),
  amount numeric(12,2) not null,
  kind text not null check (kind in ('deposit','order','refund','adjustment')),
  note text, order_id uuid references orders(id),
  created_at timestamptz not null default now()
);

create table public.tickets (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id),
  order_public_id text, message text not null,
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);

-- Row level security: users see only their own rows, admins see everything.
alter table profiles enable row level security;
alter table platforms enable row level security;
alter table services enable row level security;
alter table orders enable row level security;
alter table transactions enable row level security;
alter table tickets enable row level security;

create policy profiles_read on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_admin_update on profiles for update using (is_admin()) with check (is_admin());
create policy platforms_read on platforms for select using (active or is_admin());
create policy platforms_admin on platforms for all using (is_admin()) with check (is_admin());
create policy services_read on services for select using (active or is_admin());
create policy services_admin on services for all using (is_admin()) with check (is_admin());
create policy orders_read on orders for select using (user_id = auth.uid() or is_admin());
create policy transactions_read on transactions for select using (user_id = auth.uid() or is_admin());
create policy tickets_read on tickets for select using (user_id = auth.uid() or is_admin());
create policy tickets_insert on tickets for insert with check (user_id = auth.uid());
create policy tickets_admin_update on tickets for update using (is_admin()) with check (is_admin());
-- No insert/update policies on orders, transactions or balances: they change only through the functions below.

create function public.place_order(p_service bigint, p_link text, p_qty int) returns orders
language plpgsql security definer set search_path = public as $$
declare s services; u profiles; o orders; c numeric(12,2); pat text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into s from services where id = p_service and active;
  if not found then raise exception 'Service unavailable'; end if;
  if p_qty < s.min_qty or p_qty > s.max_qty then raise exception 'Quantity must be between % and %', s.min_qty, s.max_qty; end if;
  select link_pattern into pat from platforms where id = s.platform_id;
  if p_link !~* pat then raise exception 'Link does not match this platform'; end if;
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

create function public.admin_set_order_status(p_order uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'Order not found'; end if;
  if o.status = 'cancelled' and p_status <> 'cancelled' then raise exception 'Cancelled orders are final'; end if;
  if p_status = 'cancelled' and o.status <> 'cancelled' then
    update profiles set balance = balance + o.charge where id = o.user_id;
    insert into transactions (user_id, amount, kind, note, order_id) values (o.user_id, o.charge, 'refund', 'Refund ' || o.public_id, o.id);
  end if;
  update orders set status = p_status, admin_note = coalesce(p_note, admin_note), updated_at = now() where id = p_order;
end $$;

create function public.admin_adjust_balance(p_user uuid, p_amount numeric, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  update profiles set balance = balance + p_amount where id = p_user;
  insert into transactions (user_id, amount, kind, note)
    values (p_user, p_amount, case when p_amount > 0 then 'deposit' else 'adjustment' end, coalesce(p_note, 'Admin adjustment'));
end $$;

revoke all on function place_order, admin_set_order_status, admin_adjust_balance from public, anon;
grant execute on function place_order, admin_set_order_status, admin_adjust_balance to authenticated;

-- Starter catalogue (edit later from the admin dashboard).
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

-- After you sign up in the app, make yourself admin:
-- update profiles set role = 'admin' where email = 'you@example.com';
