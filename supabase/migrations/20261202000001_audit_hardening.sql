-- Audit hardening. Apply after 20261201000001; preserves existing data and RPC signatures.
-- Existing issued tokens retain their lease when this migration is applied.
update public.usage_logs u set meta = u.meta || jsonb_build_object('lease_until', s.started_at + make_interval(secs => s.max_seconds + 20))
from public.speaking_sessions s
where u.kind = 'voice_session' and u.meta ->> 'session_id' = s.id::text and s.transport = 'realtime';
create index usage_voice_session_idx on public.usage_logs ((meta ->> 'session_id')) where kind = 'voice_seconds';
create index usage_voice_lease_idx on public.usage_logs (user_id, created_at) where kind = 'voice_session';
-- Cover tokens that were already live before the upgrade, including early-ended sessions.
update public.usage_logs u set units = greatest(u.units, s.max_seconds)
from public.speaking_sessions s where u.kind = 'voice_seconds' and u.meta ->> 'session_id' = s.id::text
and s.transport = 'realtime' and s.started_at + make_interval(secs => s.max_seconds + 20) > now();
insert into public.usage_logs (user_id, kind, units, requests, provider, model, meta)
select s.user_id, 'voice_seconds', s.max_seconds, 0, s.provider, s.model, jsonb_build_object('session_id', s.id, 'reserved', true)
from public.speaking_sessions s where s.transport = 'realtime' and s.status = 'active'
and not exists (select 1 from public.usage_logs u where u.kind = 'voice_seconds' and u.meta ->> 'session_id' = s.id::text);

create or replace function public.start_voice_session(
    p_user uuid,
    p_provider text,
    p_model text,
    p_level text,
    p_topic text,
    p_scenario text,
    p_session_seconds int,
    p_user_daily_seconds int,
    p_user_minute_limit int,
    p_global_daily_seconds int,
    p_global_concurrent int
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
    v_used int;
    v_remaining int;
    v_grant int;
    v_active int;
    v_global_used int;
    v_recent int;
    v_id uuid;
begin
    perform pg_advisory_xact_lock(hashtextextended('quota:' || p_user::text, 0));
    perform pg_advisory_xact_lock(hashtextextended('voice:global', 0));

    -- Close abandoned sessions. Existing reservations are not charged twice.
    with expired as (
        update public.speaking_sessions
           set status = 'expired',
               ended_at = started_at + make_interval(secs => max_seconds),
               duration_seconds = max_seconds
         where status = 'active'
           and transport = 'realtime'
           and started_at + make_interval(secs => max_seconds + 120) < now()
        returning id, user_id, max_seconds, provider, model
    )
    insert into public.usage_logs (user_id, kind, units, requests, provider, model, meta)
    select user_id, 'voice_seconds', max_seconds, 0, provider, model, jsonb_build_object('session_id', id, 'expired', true)
        from expired e where not exists (select 1 from public.usage_logs u where u.kind = 'voice_seconds' and u.meta ->> 'session_id' = e.id::text);

    if exists (
        select 1 from public.usage_logs
         where user_id = p_user and kind = 'voice_session' and (meta ->> 'lease_until')::timestamptz > now()
    ) then
        return jsonb_build_object('allowed', false, 'reason', 'session_active');
    end if;

    select count(*) into v_recent
        from public.usage_logs
       where user_id = p_user
         and kind in ('chat', 'assist', 'evaluation', 'stt', 'tts', 'voice_session')
         and created_at >= now() - interval '1 minute';
    if v_recent >= p_user_minute_limit then
        return jsonb_build_object('allowed', false, 'reason', 'rate_limited');
    end if;

    -- Usage comes from usage_logs, which users cannot delete (deleting a session's
    -- transcript must not refund its voice time).
    select coalesce(sum(units), 0) into v_used
        from public.usage_logs
       where user_id = p_user and kind = 'voice_seconds' and created_at >= v_day_start;
    v_remaining := p_user_daily_seconds - v_used;
    if v_remaining < 30 then
        return jsonb_build_object('allowed', false, 'reason', 'user_daily_voice', 'used_seconds', v_used, 'limit_seconds', p_user_daily_seconds);
    end if;
    v_grant := least(p_session_seconds, v_remaining);

    select count(*) into v_active
        from public.usage_logs
       where kind = 'voice_session' and (meta ->> 'lease_until')::timestamptz > now();
    if v_active >= p_global_concurrent then
        return jsonb_build_object('allowed', false, 'reason', 'global_concurrent');
    end if;

    select coalesce((select sum(units) from public.usage_logs where kind = 'voice_seconds' and created_at >= v_day_start), 0)
         + coalesce((select sum(max_seconds) from public.speaking_sessions s where status = 'active' and transport = 'realtime' and not exists (select 1 from public.usage_logs u where u.kind = 'voice_seconds' and u.meta ->> 'session_id' = s.id::text)), 0)
        into v_global_used;
    v_grant := least(v_grant, p_global_daily_seconds - v_global_used);
    if v_grant < 30 then
        return jsonb_build_object('allowed', false, 'reason', 'global_daily_voice');
    end if;

    insert into public.speaking_sessions (user_id, transport, provider, model, level, topic, scenario_id, max_seconds)
    values (p_user, 'realtime', p_provider, p_model, p_level, p_topic, p_scenario, v_grant)
    returning id into v_id;

    insert into public.usage_logs (user_id, kind, units, requests, provider, model, meta)
    values (p_user, 'voice_session', 1, 1, p_provider, p_model, jsonb_build_object('session_id', v_id, 'lease_until', now() + make_interval(secs => v_grant)));

    -- A browser can close the app session without revoking its provider token.
    -- Reserve the grant once; client end/delete must never refund it.
    insert into public.usage_logs (user_id, kind, units, requests, provider, model, meta)
    values (p_user, 'voice_seconds', v_grant, 0, p_provider, p_model, jsonb_build_object('session_id', v_id, 'reserved', true));

    return jsonb_build_object(
        'expires_at', now() + make_interval(secs => v_grant),
        'allowed', true, 'session_id', v_id, 'max_seconds', v_grant,
        'used_seconds', v_used, 'limit_seconds', p_user_daily_seconds
    );
end;
$$;

create or replace function public.finish_speaking_session(
    p_user uuid,
    p_session uuid,
    p_status text,
    p_error_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_row public.speaking_sessions%rowtype;
    v_duration int;
begin
    if p_status not in ('completed', 'failed') then
        raise exception 'invalid status' using errcode = '22023';
    end if;

    select * into v_row from public.speaking_sessions
     where id = p_session and user_id = p_user
     for update;
    if not found then
        return jsonb_build_object('ok', false, 'reason', 'not_found');
    end if;
    if v_row.status <> 'active' then
        return jsonb_build_object('ok', true, 'already_ended', true, 'duration_seconds', v_row.duration_seconds, 'status', v_row.status);
    end if;

    v_duration := least(
        greatest(0, floor(extract(epoch from (now() - v_row.started_at)))::int),
        v_row.max_seconds
    );

    update public.speaking_sessions
       set status = p_status, ended_at = now(), duration_seconds = v_duration, error_code = left(p_error_code, 60)
     where id = p_session;

    if v_row.transport = 'realtime' and not exists (select 1 from public.usage_logs where kind = 'voice_seconds' and meta ->> 'session_id' = p_session::text) then
        insert into public.usage_logs (user_id, kind, units, requests, provider, model, meta)
        values (p_user, 'voice_seconds', v_duration, 0, v_row.provider, v_row.model, jsonb_build_object('session_id', p_session));
    end if;

    if v_duration > 0 then
        insert into public.learning_progress (user_id, activity, ref_id, duration_seconds, completed)
        values (
            p_user,
            case when v_row.scenario_id is not null then 'roleplay' else 'speaking' end,
            p_session::text,
            v_duration,
            p_status = 'completed'
        );
    end if;

    return jsonb_build_object('ok', true, 'duration_seconds', v_duration, 'status', p_status);
end;
$$;


-- Metadata cannot be removed while its object remains: otherwise repeatedly
-- deleting metadata would bypass the 20/60-clip storage quota.
create or replace function public.guard_voice_clip_delete()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_exists boolean;
begin
    if to_regclass('storage.objects') is not null then
        execute 'select exists (select 1 from storage.objects where bucket_id = ''voice-journal'' and name = $1)'
            into v_exists using old.storage_path;
        if v_exists then raise exception 'voice_clip_file_exists: remove the Storage file first' using errcode = '23514'; end if;
    end if;
    return old;
end;
$$;
create trigger voice_clips_guard_delete before delete on public.voice_clips
for each row execute function public.guard_voice_clip_delete();
revoke all on function public.guard_voice_clip_delete() from public, anon, authenticated;

-- Serialize upload authorization with deletion of the matching metadata row.
create or replace function public.authorize_voice_clip_upload(p_path text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
    perform 1 from public.voice_clips where storage_path = p_path and user_id = (select auth.uid()) for key share;
    return found;
end;
$$;
revoke all on function public.authorize_voice_clip_upload(text) from public, anon;
grant execute on function public.authorize_voice_clip_upload(text) to authenticated;
do $$ begin
    if to_regclass('storage.objects') is not null then
        execute 'drop policy if exists voice_journal_insert on storage.objects';
        execute $p$ create policy voice_journal_insert on storage.objects for insert to authenticated
            with check (bucket_id = 'voice-journal' and public.authorize_voice_clip_upload(name)) $p$;
    end if;
end; $$;

create or replace function public.limit_push_subscriptions()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
    perform pg_advisory_xact_lock(hashtextextended('push:' || new.user_id::text, 0));
    -- INSERT ... ON CONFLICT DO NOTHING still invokes this trigger at the cap.
    if exists (select 1 from public.push_subscriptions where user_id = new.user_id and endpoint = new.endpoint) then return new; end if;
    if (select count(*) from public.push_subscriptions where user_id = new.user_id) >= 10 then
        raise exception 'push_subscription_limit' using errcode = '23514';
    end if;
    return new;
end;
$$;

-- Allocate transcript sequence numbers under a session row lock. Realtime end
-- retries are idempotent even if multiple tabs submit the transcript together.
create or replace function public.append_speaking_transcripts(p_user uuid, p_session uuid, p_lines jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
    v_session public.speaking_sessions%rowtype;
    v_start int;
begin
    select * into v_session from public.speaking_sessions where id = p_session and user_id = p_user for update;
    if not found then raise exception 'session not found' using errcode = '42501'; end if;
    if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) > 300 then
        raise exception 'invalid transcript' using errcode = '22023';
    end if;
    select coalesce(max(seq), -1) + 1 into v_start from public.speaking_transcripts where session_id = p_session;
    if v_session.transport = 'realtime' and v_start > 0 then return; end if;
    if v_start + jsonb_array_length(p_lines) > 1000 then raise exception 'transcript limit' using errcode = '23514'; end if;
    insert into public.speaking_transcripts (session_id, user_id, seq, role, text)
    select p_session, p_user, v_start + n::int - 1, line ->> 'role', left(line ->> 'text', 4000)
    from jsonb_array_elements(p_lines) with ordinality as lines(line, n);
end;
$$;
revoke all on function public.append_speaking_transcripts(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.append_speaking_transcripts(uuid, uuid, jsonb) to service_role;

-- Fallback sessions do not call AI at creation, but still allocate persisted rows.
-- Keep a non-deletable rate record so deleting session history cannot bypass it.
create or replace function public.create_fallback_session(
    p_user uuid, p_provider text, p_model text, p_level text, p_topic text,
    p_scenario text, p_max_seconds int, p_minute_limit int
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
    perform pg_advisory_xact_lock(hashtextextended('quota:' || p_user::text, 0));
    if (select count(*) from public.usage_logs where user_id = p_user and kind <> 'voice_seconds' and created_at >= now() - interval '1 minute') >= greatest(1, least(p_minute_limit, 600)) then
        raise exception 'fallback_rate_limited' using errcode = '23514';
    end if;
    insert into public.speaking_sessions(user_id, transport, provider, model, level, topic, scenario_id, max_seconds)
    values (p_user, 'fallback', p_provider, p_model, p_level, p_topic, p_scenario, p_max_seconds) returning id into v_id;
    insert into public.usage_logs(user_id, kind, units, requests, provider, model, meta)
    values (p_user, 'voice_session', 0, 0, p_provider, p_model, jsonb_build_object('session_id', v_id, 'transport', 'fallback'));
    return v_id;
end;
$$;
revoke all on function public.create_fallback_session(uuid,text,text,text,text,text,int,int) from public, anon, authenticated;
grant execute on function public.create_fallback_session(uuid,text,text,text,text,text,int,int) to service_role;
create or replace function public.consume_ai_quota(
    p_user uuid, p_kind text, p_units int, p_requests int,
    p_user_daily_limit int, p_user_minute_limit int, p_global_daily_limit int,
    p_provider text default null, p_model text default null, p_meta jsonb default '{}'::jsonb,
    p_global_minute_limit int default 10
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    v_day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
    v_user_today int; v_user_minute int; v_global_today int; v_global_minute int; v_id bigint;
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
    select coalesce(sum(requests),0) into v_global_minute from public.usage_logs where provider is not distinct from p_provider and model is not distinct from p_model and kind in ('chat','assist','evaluation','stt','tts') and created_at >= now() - interval '1 minute';
    if v_global_minute + p_requests > p_global_minute_limit then return jsonb_build_object('allowed',false,'reason','global_rate_limited'); end if;
    insert into public.usage_logs(user_id,kind,units,requests,provider,model,meta) values(p_user,p_kind,p_units,p_requests,p_provider,p_model,coalesce(p_meta,'{}'::jsonb)) returning id into v_id;
    return jsonb_build_object('allowed',true,'log_id',v_id,'used',v_user_today+p_units,'limit',p_user_daily_limit);
end;
$$;


-- Retrying an existing clip must also work when the user's slot quota is full.
create or replace function public.limit_voice_clips()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_limit int := case when public.is_pro(new.user_id) then 60 else 20 end;
begin
    perform pg_advisory_xact_lock(hashtextextended('clips:' || new.user_id::text, 0));
    if exists (select 1 from public.voice_clips where id = new.id and user_id = new.user_id) then return new; end if;
    if (select count(*) from public.voice_clips where user_id = new.user_id) >= v_limit then
        raise exception 'voice_clip_limit:%', v_limit using errcode = '23514';
    end if;
    return new;
end;
$$;
