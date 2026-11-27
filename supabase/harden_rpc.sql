-- Run this in the Supabase SQL Editor before making the Vercel app public.
--
-- Customer order placement stays public because the existing app uses a
-- passwordless name + phone flow:
--   canteen_place_order -> anon, authenticated, service_role
--
-- Owner status changes must only happen through the verified Vercel function,
-- which calls the canteen-db bridge with its server-side secret:
--   canteen_update_order_status -> service_role only

revoke execute on function public.canteen_update_order_status(jsonb) from anon, authenticated;
grant execute on function public.canteen_update_order_status(jsonb) to service_role;

-- Optional: also move order placement behind a Vercel function later if you
-- add rate limiting or CAPTCHA. Until then, keep the anon grant below.
grant execute on function public.canteen_place_order(jsonb) to anon, authenticated, service_role;

select 'Owner RPC hardened. Customer RPC remains public.' as next_step;
