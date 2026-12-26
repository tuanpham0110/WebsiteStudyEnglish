-- Shares the free AI quota fairly when many people study on the same day.
-- Only consume_ai_quota changes: same arguments, one new refusal reason ('fair_share').
-- An older API still works with it (it shows its general daily-limit message).
create or replace function public.consume_ai_quota(
    p_user uuid, p_kind text, p_units int, p_requests int,
    p_user_daily_limit int, p_user_minute_limit int, p_global_daily_limit int,
    p_provider text default null, p_model text default null, p_meta jsonb default '{}'::jsonb,
    p_global_minute_limit int default 10
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    v_day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
    v_user_today int; v_user_minute int; v_global_today int; v_global_minute int; v_id bigint;
    v_user_requests int; v_share int;
begin
    if p_kind not in ('chat','assist','evaluation','stt','tts') or p_units < 1 or p_requests < 1 or p_global_minute_limit < 1 then
        raise exception 'invalid quota parameters' using errcode = '22023';
    end if;
    perform pg_advisory_xact_lock(hashtextextended('quota:' || p_user::text, 0));
    select coalesce(sum(units),0) into v_user_today from public.usage_logs where user_id = p_user and (kind = p_kind or (p_kind in ('assist','stt') and kind in ('assist','stt'))) and status = 'ok' and created_at >= v_day_start;
    if v_user_today + p_units > p_user_daily_limit then return jsonb_build_object('allowed',false,'reason','user_daily','used',v_user_today,'limit',p_user_daily_limit); end if;
    select count(*) into v_user_minute from public.usage_logs where user_id = p_user and kind <> 'voice_seconds' and created_at >= now() - interval '1 minute';
    if v_user_minute >= p_user_minute_limit then return jsonb_build_object('allowed',false,'reason','rate_limited'); end if;
    -- This transaction lock coordinates users across all Worker isolates.
    perform pg_advisory_xact_lock(hashtextextended('quota:global',0));
    select coalesce(sum(requests),0) into v_global_today from public.usage_logs where kind in ('chat','assist','evaluation','stt','tts') and created_at >= v_day_start;
    if v_global_today + p_requests > p_global_daily_limit then return jsonb_build_object('allowed',false,'reason','global_daily'); end if;
    -- Last 30% of the shared daily quota: people who already had their share make room for the others.
    if v_global_today >= p_global_daily_limit * 0.7 then
        v_share := case when public.is_pro(p_user) then 40 else 12 end;
        select coalesce(sum(requests),0) into v_user_requests from public.usage_logs where user_id = p_user and kind in ('chat','assist','evaluation','stt','tts') and created_at >= v_day_start;
        if v_user_requests + p_requests > v_share then return jsonb_build_object('allowed',false,'reason','fair_share','used',v_user_requests,'limit',v_share); end if;
    end if;
    select coalesce(sum(requests),0) into v_global_minute from public.usage_logs where provider is not distinct from p_provider and model is not distinct from p_model and kind in ('chat','assist','evaluation','stt','tts') and created_at >= now() - interval '1 minute';
    if v_global_minute + p_requests > p_global_minute_limit then return jsonb_build_object('allowed',false,'reason','global_rate_limited'); end if;
    insert into public.usage_logs(user_id,kind,units,requests,provider,model,meta) values(p_user,p_kind,p_units,p_requests,p_provider,p_model,coalesce(p_meta,'{}'::jsonb)) returning id into v_id;
    return jsonb_build_object('allowed',true,'log_id',v_id,'used',v_user_today+p_units,'limit',p_user_daily_limit);
end;
$$;
