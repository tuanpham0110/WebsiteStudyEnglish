-- The trigger that names new catalog words calls is_admin(), which the service role could not run,
-- so server-side inserts into vocabulary failed ("permission denied for function is_admin").
-- For the service role is_admin() is simply false (no signed-in user): no new rights are given.
grant execute on function public.is_admin() to service_role;
