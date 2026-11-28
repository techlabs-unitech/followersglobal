-- DEV ONLY. Wipes every Boostly table and function. Never run on a live database.
drop table if exists announcements, tickets, transactions, order_ops, orders, service_ops, services, platforms, profiles cascade;
drop function if exists place_order(bigint, text, int);
drop function if exists admin_set_order_status(uuid, text, text);
drop function if exists admin_set_order_status(uuid, text, text, int);
drop function if exists admin_adjust_balance(uuid, numeric, text);
drop function if exists admin_set_role(uuid, text);
drop function if exists update_my_profile(text);
drop function if exists admin_stats();
drop function if exists system_apply_provider_status(uuid, text, text, int, int);
drop function if exists apply_refund(orders, numeric, uuid);
