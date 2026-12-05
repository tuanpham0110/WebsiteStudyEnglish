-- Friend requests: limits that cannot be reset, and the 200-friend cap on both sides.
-- Leaderboard: at most 50 entries, even when many learners tie.

-- 1. Ledger of sent requests. Users cannot read or delete it (no policies), so
--    cancelling a request no longer resets the hourly limit, and nobody can
--    cancel and re-send to the same person over and over.
create table public.friend_request_log (
    id bigint generated always as identity primary key,
    requester_id uuid not null references public.profiles (id) on delete cascade,
    addressee_id uuid not null references public.profiles (id) on delete cascade,
    created_at timestamptz not null default now()
);
create index friend_request_log_requester_idx on public.friend_request_log (requester_id, created_at);
create index friend_request_log_addressee_idx on public.friend_request_log (addressee_id);
alter table public.friend_request_log enable row level security;
revoke all on public.friend_request_log from anon, authenticated;
grant all on public.friend_request_log to service_role;

-- Requests already pending count as sent, so the limits hold from day one.
insert into public.friend_request_log (requester_id, addressee_id, created_at)
select requester_id, addressee_id, created_at
  from public.friendships
 where status = 'pending' and created_at > now() - interval '1 day';

-- Both users' locks, always in the same order (no deadlock). Every change that
-- can add a friend takes them, so concurrent requests cannot pass a limit together.
create or replace function public.lock_friend_pair(p_a uuid, p_b uuid)
returns void
language sql
set search_path = ''
as $$
    select pg_advisory_xact_lock(hashtextextended('friends-user:' || least(p_a, p_b)::text, 0)),
           pg_advisory_xact_lock(hashtextextended('friends-user:' || greatest(p_a, p_b)::text, 0));
$$;
revoke execute on function public.lock_friend_pair(uuid, uuid) from public, anon, authenticated;

create or replace function public.friend_count(p_user uuid)
returns int
language sql
stable
set search_path = ''
as $$
    select count(*)::int from public.friendships where status = 'accepted' and p_user in (requester_id, addressee_id);
$$;
revoke execute on function public.friend_count(uuid) from public, anon, authenticated;

create or replace function public.send_friend_request(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_uid uuid := (select auth.uid());
    v_target public.profiles%rowtype;
    v_existing public.friendships%rowtype;
begin
    if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
    select * into v_target from public.profiles where friend_code = upper(btrim(coalesce(p_code, '')));
    if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
    if v_target.id = v_uid then return jsonb_build_object('ok', false, 'reason', 'self'); end if;

    perform public.lock_friend_pair(v_uid, v_target.id);
    select * into v_existing from public.friendships
     where least(requester_id, addressee_id) = least(v_uid, v_target.id)
       and greatest(requester_id, addressee_id) = greatest(v_uid, v_target.id);
    if found then
        if v_existing.status = 'accepted' then
            return jsonb_build_object('ok', false, 'reason', 'already_friends');
        elsif v_existing.requester_id = v_uid then
            return jsonb_build_object('ok', false, 'reason', 'already_pending');
        end if;
        -- They already asked us: accept, if neither list is full.
        if public.friend_count(v_uid) >= 200 then return jsonb_build_object('ok', false, 'reason', 'too_many_friends'); end if;
        if public.friend_count(v_target.id) >= 200 then return jsonb_build_object('ok', false, 'reason', 'their_friends_full'); end if;
        update public.friendships set status = 'accepted', responded_at = now()
         where requester_id = v_existing.requester_id and addressee_id = v_existing.addressee_id;
        return jsonb_build_object('ok', true, 'status', 'accepted', 'display_name', v_target.display_name);
    end if;

    -- The ledger only needs the last day.
    delete from public.friend_request_log where requester_id = v_uid and created_at < now() - interval '1 day';
    if (select count(*) from public.friend_request_log where requester_id = v_uid and created_at > now() - interval '1 hour') >= 20 then
        return jsonb_build_object('ok', false, 'reason', 'rate_limited');
    end if;
    if (select count(*) from public.friend_request_log where requester_id = v_uid and addressee_id = v_target.id) >= 3 then
        return jsonb_build_object('ok', false, 'reason', 'recently_sent');
    end if;
    if (select count(*) from public.friendships where requester_id = v_uid and status = 'pending') >= 30 then
        return jsonb_build_object('ok', false, 'reason', 'too_many_pending');
    end if;
    if public.friend_count(v_uid) >= 200 then
        return jsonb_build_object('ok', false, 'reason', 'too_many_friends');
    end if;

    insert into public.friendships (requester_id, addressee_id) values (v_uid, v_target.id);
    insert into public.friend_request_log (requester_id, addressee_id) values (v_uid, v_target.id);
    return jsonb_build_object('ok', true, 'status', 'pending', 'display_name', v_target.display_name);
end;
$$;

-- Accepting checks the cap on both sides; the reason is the error message
-- (the function keeps its boolean result for existing clients).
create or replace function public.respond_friend_request(p_requester uuid, p_accept boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_uid uuid := (select auth.uid());
begin
    if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
    if not p_accept then
        delete from public.friendships
         where requester_id = p_requester and addressee_id = v_uid and status = 'pending';
        return found;
    end if;
    perform public.lock_friend_pair(v_uid, p_requester);
    if not exists (select 1 from public.friendships where requester_id = p_requester and addressee_id = v_uid and status = 'pending') then
        return false;
    end if;
    if public.friend_count(v_uid) >= 200 then raise exception 'too_many_friends' using errcode = 'P0001'; end if;
    if public.friend_count(p_requester) >= 200 then raise exception 'their_friends_full' using errcode = 'P0001'; end if;
    update public.friendships set status = 'accepted', responded_at = now()
     where requester_id = p_requester and addressee_id = v_uid and status = 'pending';
    return found;
end;
$$;

-- 2. Leaderboard: tied learners share a rank, but the list stops at 50 rows
--    (rank() alone returned everyone tied at 50th place).
create or replace function public.get_leaderboard(p_scope text default 'global', p_week_offset int default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_uid uuid := (select auth.uid());
    v_start timestamptz;
    v_end timestamptz;
    v_ids uuid[];
    v_opt boolean;
    v_entries jsonb;
    v_my_rank int;
    v_my_xp int;
begin
    if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
    if p_scope not in ('global', 'friends') or p_week_offset not between 0 and 12 then
        raise exception 'invalid parameters' using errcode = '22023';
    end if;
    v_start := (date_trunc('week', now() at time zone 'Asia/Ho_Chi_Minh') - make_interval(weeks => p_week_offset)) at time zone 'Asia/Ho_Chi_Minh';
    v_end := v_start + interval '7 days';
    select leaderboard_opt_in into v_opt from public.profiles where id = v_uid;
    select coalesce((select x.xp from public.xp_between(v_start, v_end, array[v_uid]) x), 0) into v_my_xp;

    if p_scope = 'friends' then
        v_ids := array(
            select v_uid
            union
            select case when f.requester_id = v_uid then f.addressee_id else f.requester_id end
              from public.friendships f
             where f.status = 'accepted' and v_uid in (f.requester_id, f.addressee_id)
        );
        with x as (select * from public.xp_between(v_start, v_end, v_ids)),
        ranked as (
            select p.id, coalesce(p.display_name, 'Người học') as name, p.level, coalesce(x.xp, 0) as xp,
                   rank() over (order by coalesce(x.xp, 0) desc) as rnk
              from public.profiles p left join x on x.user_id = p.id
             where p.id = any (v_ids)
        )
        select coalesce(jsonb_agg(jsonb_build_object('rank', rnk, 'display_name', name, 'level', level, 'xp', xp, 'is_me', id = v_uid) order by rnk, name, id), '[]'::jsonb),
               max(rnk) filter (where id = v_uid)
          into v_entries, v_my_rank
          from ranked;
    else
        with x as (select * from public.xp_between(v_start, v_end, null)),
        ranked as (
            select p.id, coalesce(p.display_name, 'Người học') as name, p.level, x.xp,
                   rank() over (order by x.xp desc) as rnk,
                   row_number() over (order by x.xp desc, coalesce(p.display_name, 'Người học'), p.id) as pos
              from x join public.profiles p on p.id = x.user_id
             where p.leaderboard_opt_in and x.xp > 0
        )
        select coalesce(jsonb_agg(jsonb_build_object('rank', rnk, 'display_name', name, 'level', level, 'xp', xp, 'is_me', id = v_uid) order by pos) filter (where pos <= 50), '[]'::jsonb),
               max(rnk) filter (where id = v_uid)
          into v_entries, v_my_rank
          from ranked;
    end if;

    return jsonb_build_object(
        'scope', p_scope,
        'week_start', v_start,
        'week_end', v_end,
        'entries', v_entries,
        'me', jsonb_build_object('xp', v_my_xp, 'rank', v_my_rank, 'opted_in', coalesce(v_opt, false))
    );
end;
$$;
revoke execute on function public.send_friend_request(text) from public, anon;
revoke execute on function public.respond_friend_request(uuid, boolean) from public, anon;
revoke execute on function public.get_leaderboard(text, int) from public, anon;
grant execute on function public.send_friend_request(text) to authenticated;
grant execute on function public.respond_friend_request(uuid, boolean) to authenticated;
grant execute on function public.get_leaderboard(text, int) to authenticated;
