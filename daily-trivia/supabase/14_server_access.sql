-- TenFold: let the server-side functions (stripe-webhook, paypal, send-reminders) use the tables they write to.
-- Newer Supabase projects don't grant new tables to the service_role automatically. Players still can't touch them.
grant select, insert, update, delete on public.subscriptions to service_role;
grant select, insert, update, delete on public.push_subscriptions, public.push_config to service_role;
