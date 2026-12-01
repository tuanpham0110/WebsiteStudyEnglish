-- EnglishAI — FSRS state, friends & weekly leaderboard, Pro plan with bank-transfer
-- orders confirmed by an admin, Web Push study reminders and cross-device voice journal.
-- Run once, after the three earlier migrations.
--
-- Supabase grants new public tables to anon/authenticated by default; every table
-- below revokes that first and grants only what the app needs.

-- =========================================================================
-- Helpers
-- =========================================================================
-- Unambiguous alphabet (no I, O, 0, 1). Codes are identifiers, not secrets.
create or replace function public.random_code(p_len int)
returns text
language sql
volatile
set search_path = ''
as $$
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
      from generate_series(1, p_len);
$$;
revoke execute on function public.random_code(int) from public, anon, authenticated;

-- =========================================================================
-- 1. FSRS scheduler state
-- =========================================================================
-- The whole ts-fsrs card (stability, difficulty, state, …) is stored as JSON so the
-- model version can change without a schema change. due_at / interval_days /
-- repetitions / lapses / status stay in sync for queries and the dashboard.
alter table public.user_vocabulary
    add column fsrs_card jsonb
        check (fsrs_card is null or (jsonb_typeof(fsrs_card) = 'object' and pg_column_size(fsrs_card) < 2000));
grant insert (fsrs_card), update (fsrs_card) on public.user_vocabulary to authenticated;

alter table public.user_settings
    add column desired_retention numeric(3, 2) not null default 0.90 check (desired_retention between 0.70 and 0.97),
    add column reminder_enabled boolean not null default false,
    add column reminder_hour smallint not null default 20 check (reminder_hour between 0 and 23),
    add column last_reminder_on date,
    add column last_push_test_at timestamptz;
grant update (desired_retention, reminder_enabled, reminder_hour) on public.user_settings to authenticated;

-- =========================================================================
-- 2. Friends & weekly leaderboard
-- =========================================================================
alter table public.profiles
    add column leaderboard_opt_in boolean not null default false,
    add column friend_code text unique check (friend_code ~ '^[A-HJ-NP-Z2-9]{8}$');
grant update (leaderboard_opt_in) on public.profiles to authenticated;

create or replace function public.assign_friend_code()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    v_code text;
begin
    if new.friend_code is null then
        loop
            v_code := public.random_code(8);
            exit when not exists (select 1 from public.profiles where friend_code = v_code);
        end loop;
        new.friend_code := v_code;
    end if;
    return new;
end;
$$;
create trigger profiles_friend_code before insert on public.profiles
    for each row execute function public.assign_friend_code();
revoke execute on function public.assign_friend_code() from public, anon, authenticated;

do $$
declare
    r record;
    v_code text;
begin
    for r in select id from public.profiles where friend_code is null loop
        loop
            v_code := public.random_code(8);
            exit when not exists (select 1 from public.profiles where friend_code = v_code);
        end loop;
        update public.profiles set friend_code = v_code where id = r.id;
    end loop;
end;
$$;
alter table public.profiles alter column friend_code set not null;

create table public.friendships (
    requester_id uuid not null references public.profiles (id) on delete cascade,
    addressee_id uuid not null references public.profiles (id) on delete cascade,
    status text not null default 'pending' check (status in ('pending', 'accepted')),
    created_at timestamptz not null default now(),
    responded_at timestamptz,
    primary key (requester_id, addressee_id),
    check (requester_id <> addressee_id)
);
create unique index friendships_pair_idx on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on public.friendships (addressee_id, status);

alter table public.friendships enable row level security;
revoke all on public.friendships from anon, authenticated;
create policy friendships_select_party on public.friendships for select to authenticated
    using ((select auth.uid()) in (requester_id, addressee_id));
-- Either party may cancel, decline or unfriend. Creating/accepting goes through functions.
create policy friendships_delete_party on public.friendships for delete to authenticated
    using ((select auth.uid()) in (requester_id, addressee_id));
grant select, delete on public.friendships to authenticated;
grant all on public.friendships to service_role;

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

    perform pg_advisory_xact_lock(hashtextextended('friends:' || least(v_uid, v_target.id)::text || greatest(v_uid, v_target.id)::text, 0));
    select * into v_existing from public.friendships
     where least(requester_id, addressee_id) = least(v_uid, v_target.id)
       and greatest(requester_id, addressee_id) = greatest(v_uid, v_target.id);
    if found then
        if v_existing.status = 'accepted' then
            return jsonb_build_object('ok', false, 'reason', 'already_friends');
        elsif v_existing.requester_id = v_uid then
            return jsonb_build_object('ok', false, 'reason', 'already_pending');
        end if;
        -- They already asked us: accept.
        update public.friendships set status = 'accepted', responded_at = now()
         where requester_id = v_existing.requester_id and addressee_id = v_existing.addressee_id;
        return jsonb_build_object('ok', true, 'status', 'accepted', 'display_name', v_target.display_name);
    end if;

    if (select count(*) from public.friendships where requester_id = v_uid and created_at > now() - interval '1 hour') >= 20 then
        return jsonb_build_object('ok', false, 'reason', 'rate_limited');
    end if;
    if (select count(*) from public.friendships where requester_id = v_uid and status = 'pending') >= 30 then
        return jsonb_build_object('ok', false, 'reason', 'too_many_pending');
    end if;
    if (select count(*) from public.friendships where status = 'accepted' and v_uid in (requester_id, addressee_id)) >= 200 then
        return jsonb_build_object('ok', false, 'reason', 'too_many_friends');
    end if;

    insert into public.friendships (requester_id, addressee_id) values (v_uid, v_target.id);
    return jsonb_build_object('ok', true, 'status', 'pending', 'display_name', v_target.display_name);
end;
$$;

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
    if p_accept then
        update public.friendships set status = 'accepted', responded_at = now()
         where requester_id = p_requester and addressee_id = v_uid and status = 'pending';
    else
        delete from public.friendships
         where requester_id = p_requester and addressee_id = v_uid and status = 'pending';
    end if;
    return found;
end;
$$;

-- Names of the other party are only visible through this function (profiles RLS
-- stays owner-only), and only for people with a friendship row with the caller.
create or replace function public.list_friends()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
    with me as (select (select auth.uid()) as id),
    rows as (
        select f.*, case when f.requester_id = me.id then f.addressee_id else f.requester_id end as other_id,
               f.requester_id = me.id as outgoing
          from public.friendships f, me
         where me.id in (f.requester_id, f.addressee_id)
    )
    select jsonb_build_object(
        'friend_code', (select friend_code from public.profiles where id = (select id from me)),
        'friends', coalesce((select jsonb_agg(jsonb_build_object('user_id', r.other_id, 'display_name', coalesce(p.display_name, 'Người học'), 'level', p.level, 'since', coalesce(r.responded_at, r.created_at)) order by p.display_name)
                               from rows r join public.profiles p on p.id = r.other_id where r.status = 'accepted'), '[]'::jsonb),
        'incoming', coalesce((select jsonb_agg(jsonb_build_object('user_id', r.other_id, 'display_name', coalesce(p.display_name, 'Người học'), 'level', p.level, 'created_at', r.created_at) order by r.created_at desc)
                               from rows r join public.profiles p on p.id = r.other_id where r.status = 'pending' and not r.outgoing), '[]'::jsonb),
        'outgoing', coalesce((select jsonb_agg(jsonb_build_object('user_id', r.other_id, 'display_name', coalesce(p.display_name, 'Người học'), 'level', p.level, 'created_at', r.created_at) order by r.created_at desc)
                               from rows r join public.profiles p on p.id = r.other_id where r.status = 'pending' and r.outgoing), '[]'::jsonb)
    );
$$;

create or replace function public.regenerate_friend_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_uid uuid := (select auth.uid());
    v_code text;
begin
    if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
    loop
        v_code := public.random_code(8);
        exit when not exists (select 1 from public.profiles where friend_code = v_code);
    end loop;
    update public.profiles set friend_code = v_code where id = v_uid;
    return v_code;
end;
$$;

-- Weekly XP from server-timestamped activity. Each source is capped per day
-- (Vietnam time) so that self-reported rows cannot inflate a score without limit:
--   study minutes (max 120) + 2 × correct answers (max 100) + word reviews (max 100).
create or replace function public.xp_between(p_since timestamptz, p_until timestamptz, p_users uuid[] default null)
returns table (user_id uuid, xp int)
language sql
stable
security definer
set search_path = ''
as $$
    select s.uid, sum(s.points)::int
      from (
        select p.user_id as uid, least(floor(sum(p.duration_seconds) / 60.0), 120) as points
          from public.learning_progress p
         where p.occurred_at >= p_since and p.occurred_at < p_until and (p_users is null or p.user_id = any (p_users))
         group by p.user_id, (p.occurred_at at time zone 'Asia/Ho_Chi_Minh')::date
        union all
        select a.user_id, least(2 * count(*), 100)
          from public.exercise_attempts a
         where a.is_correct and a.skill <> 'placement' and a.created_at >= p_since and a.created_at < p_until
           and (p_users is null or a.user_id = any (p_users))
         group by a.user_id, (a.created_at at time zone 'Asia/Ho_Chi_Minh')::date
        union all
        select r.user_id, least(count(*), 100)
          from public.vocabulary_reviews r
         where r.reviewed_at >= p_since and r.reviewed_at < p_until and (p_users is null or r.user_id = any (p_users))
         group by r.user_id, (r.reviewed_at at time zone 'Asia/Ho_Chi_Minh')::date
      ) s
     group by s.uid;
$$;
revoke execute on function public.xp_between(timestamptz, timestamptz, uuid[]) from public, anon, authenticated;

create index if not exists exercise_attempts_created_idx on public.exercise_attempts (created_at);
create index if not exists learning_progress_occurred_idx on public.learning_progress (occurred_at);
create index if not exists vocabulary_reviews_reviewed_idx on public.vocabulary_reviews (reviewed_at);

-- Global board: only people who opted in. Friends board: the caller and accepted
-- friends, whatever their opt-in setting. Only display name, level and XP leave the DB.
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
        select coalesce(jsonb_agg(jsonb_build_object('rank', rnk, 'display_name', name, 'level', level, 'xp', xp, 'is_me', id = v_uid) order by rnk, name), '[]'::jsonb),
               max(rnk) filter (where id = v_uid)
          into v_entries, v_my_rank
          from ranked;
    else
        with x as (select * from public.xp_between(v_start, v_end, null)),
        ranked as (
            select p.id, coalesce(p.display_name, 'Người học') as name, p.level, x.xp,
                   rank() over (order by x.xp desc) as rnk
              from x join public.profiles p on p.id = x.user_id
             where p.leaderboard_opt_in and x.xp > 0
        )
        select coalesce(jsonb_agg(jsonb_build_object('rank', rnk, 'display_name', name, 'level', level, 'xp', xp, 'is_me', id = v_uid) order by rnk, name) filter (where rnk <= 50), '[]'::jsonb),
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
revoke execute on function public.list_friends() from public, anon;
revoke execute on function public.regenerate_friend_code() from public, anon;
revoke execute on function public.get_leaderboard(text, int) from public, anon;
grant execute on function public.send_friend_request(text) to authenticated;
grant execute on function public.respond_friend_request(uuid, boolean) to authenticated;
grant execute on function public.list_friends() to authenticated;
grant execute on function public.regenerate_friend_code() to authenticated;
grant execute on function public.get_leaderboard(text, int) to authenticated;

-- =========================================================================
-- 3. Pro plan: bank-transfer orders confirmed by an admin
-- =========================================================================
create table public.billing_settings (
    id boolean primary key default true check (id),
    enabled boolean not null default false,
    price_vnd_month int not null default 49000 check (price_vnd_month between 1000 and 10000000),
    bank_bin text check (bank_bin ~ '^[0-9]{6}$'),
    bank_name text check (char_length(bank_name) <= 80),
    account_number text check (account_number ~ '^[0-9A-Za-z]{4,19}$'),
    -- VietQR account names are upper case without diacritics.
    account_name text check (account_name ~ '^[A-Z0-9 ]{2,50}$'),
    support_contact text check (char_length(support_contact) <= 200),
    updated_at timestamptz not null default now(),
    check (not enabled or (bank_bin is not null and account_number is not null and account_name is not null))
);
insert into public.billing_settings default values;
create trigger billing_settings_updated_at before update on public.billing_settings
    for each row execute function public.set_updated_at();

alter table public.billing_settings enable row level security;
revoke all on public.billing_settings from anon, authenticated;
-- Payment details are shown to every signed-in user who wants to pay.
create policy billing_settings_read on public.billing_settings for select to authenticated using (true);
create policy billing_settings_admin_update on public.billing_settings for update to authenticated
    using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.billing_settings to authenticated;
grant update (enabled, price_vnd_month, bank_bin, bank_name, account_number, account_name, support_contact)
    on public.billing_settings to authenticated;
grant all on public.billing_settings to service_role;

create table public.subscriptions (
    user_id uuid primary key references public.profiles (id) on delete cascade,
    plan text not null default 'pro' check (plan in ('pro')),
    current_period_end timestamptz not null,
    updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
revoke all on public.subscriptions from anon, authenticated;
create policy subscriptions_select_own on public.subscriptions for select to authenticated
    using ((select auth.uid()) = user_id or (select public.is_admin()));
grant select on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;

-- Orders are kept (user_id set null) after account deletion for bookkeeping.
create table public.payment_orders (
    id uuid primary key default gen_random_uuid(),
    code text not null unique check (code ~ '^EAI[A-HJ-NP-Z2-9]{6}$'),
    user_id uuid references public.profiles (id) on delete set null,
    months int not null check (months in (1, 3, 6, 12)),
    amount_vnd int not null check (amount_vnd >= 0),
    source text not null default 'transfer' check (source in ('transfer', 'admin_grant')),
    status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled', 'expired')),
    user_reported_at timestamptz,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null default now() + interval '3 days',
    paid_at timestamptz,
    confirmed_by uuid references public.profiles (id) on delete set null,
    period_end timestamptz,
    admin_note text check (char_length(admin_note) <= 300)
);
create index payment_orders_user_idx on public.payment_orders (user_id, created_at desc);
create index payment_orders_status_idx on public.payment_orders (status, created_at desc);

alter table public.payment_orders enable row level security;
revoke all on public.payment_orders from anon, authenticated;
create policy payment_orders_select on public.payment_orders for select to authenticated
    using ((select auth.uid()) = user_id or (select public.is_admin()));
grant select on public.payment_orders to authenticated;
grant all on public.payment_orders to service_role;

create or replace function public.is_pro(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (select 1 from public.subscriptions where user_id = p_user and current_period_end > now());
$$;
revoke execute on function public.is_pro(uuid) from public, anon, authenticated;
grant execute on function public.is_pro(uuid) to service_role;

create or replace function public.current_user_is_pro()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select public.is_pro((select auth.uid()));
$$;

create or replace function public.user_plan(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
    select jsonb_build_object(
        'plan', case when s.current_period_end > now() then 'pro' else 'free' end,
        'current_period_end', s.current_period_end
    )
      from (select 1) one
      left join public.subscriptions s on s.user_id = p_user;
$$;
revoke execute on function public.user_plan(uuid) from public, anon, authenticated;
grant execute on function public.user_plan(uuid) to service_role;

create or replace function public.get_my_plan()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
    select public.user_plan((select auth.uid()))
        || jsonb_build_object('billing_enabled', (select enabled from public.billing_settings));
$$;

create or replace function public.create_payment_order(p_months int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_uid uuid := (select auth.uid());
    v_settings public.billing_settings%rowtype;
    v_code text;
    v_row public.payment_orders%rowtype;
begin
    if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
    if p_months not in (1, 3, 6, 12) then raise exception 'invalid months' using errcode = '22023'; end if;
    select * into v_settings from public.billing_settings;
    if not v_settings.enabled then return jsonb_build_object('ok', false, 'reason', 'billing_disabled'); end if;

    perform pg_advisory_xact_lock(hashtextextended('orders:' || v_uid::text, 0));
    update public.payment_orders set status = 'expired'
     where user_id = v_uid and status = 'pending' and expires_at < now();
    if (select count(*) from public.payment_orders where user_id = v_uid and status = 'pending') >= 3 then
        return jsonb_build_object('ok', false, 'reason', 'too_many_pending');
    end if;

    loop
        v_code := 'EAI' || public.random_code(6);
        exit when not exists (select 1 from public.payment_orders where code = v_code);
    end loop;
    -- The price always comes from the database, never from the client.
    insert into public.payment_orders (code, user_id, months, amount_vnd)
    values (v_code, v_uid, p_months, v_settings.price_vnd_month * p_months)
    returning * into v_row;
    return jsonb_build_object('ok', true, 'order', to_jsonb(v_row));
end;
$$;

create or replace function public.report_payment_sent(p_order uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
    update public.payment_orders set user_reported_at = now()
     where id = p_order and user_id = (select auth.uid()) and status = 'pending'
    returning true;
$$;

create or replace function public.cancel_payment_order(p_order uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
    update public.payment_orders set status = 'cancelled'
     where id = p_order and user_id = (select auth.uid()) and status = 'pending'
    returning true;
$$;

-- Extends the subscription from max(now, current end). Internal helper.
create or replace function public.extend_pro(p_user uuid, p_months int)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_end timestamptz;
begin
    insert into public.subscriptions (user_id, current_period_end)
    values (p_user, now() + make_interval(months => p_months))
    on conflict (user_id) do update
        set current_period_end = greatest(public.subscriptions.current_period_end, now()) + make_interval(months => p_months),
            updated_at = now()
    returning current_period_end into v_end;
    return v_end;
end;
$$;
revoke execute on function public.extend_pro(uuid, int) from public, anon, authenticated;

create or replace function public.admin_confirm_payment(p_order uuid, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_row public.payment_orders%rowtype;
    v_end timestamptz;
begin
    if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
    select * into v_row from public.payment_orders where id = p_order for update;
    if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
    -- Late transfers can still be confirmed after an order expired.
    if v_row.status not in ('pending', 'expired') then return jsonb_build_object('ok', false, 'reason', 'not_pending'); end if;
    if v_row.user_id is null then return jsonb_build_object('ok', false, 'reason', 'user_deleted'); end if;
    v_end := public.extend_pro(v_row.user_id, v_row.months);
    update public.payment_orders
       set status = 'paid', paid_at = now(), confirmed_by = (select auth.uid()), period_end = v_end,
           admin_note = left(nullif(btrim(coalesce(p_note, '')), ''), 300)
     where id = p_order;
    return jsonb_build_object('ok', true, 'period_end', v_end);
end;
$$;

create or replace function public.admin_cancel_payment(p_order uuid, p_note text default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
    if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
    update public.payment_orders
       set status = 'cancelled', confirmed_by = (select auth.uid()), admin_note = left(nullif(btrim(coalesce(p_note, '')), ''), 300)
     where id = p_order and status in ('pending', 'expired');
    return found;
end;
$$;

-- Complimentary Pro (e.g. a class), identified by the learner's friend code.
create or replace function public.admin_grant_pro(p_friend_code text, p_months int, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_user uuid;
    v_end timestamptz;
    v_code text;
begin
    if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
    if p_months not in (1, 3, 6, 12) then raise exception 'invalid months' using errcode = '22023'; end if;
    select id into v_user from public.profiles where friend_code = upper(btrim(coalesce(p_friend_code, '')));
    if v_user is null then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
    v_end := public.extend_pro(v_user, p_months);
    loop
        v_code := 'EAI' || public.random_code(6);
        exit when not exists (select 1 from public.payment_orders where code = v_code);
    end loop;
    insert into public.payment_orders (code, user_id, months, amount_vnd, source, status, paid_at, confirmed_by, period_end, admin_note)
    values (v_code, v_user, p_months, 0, 'admin_grant', 'paid', now(), (select auth.uid()), v_end, left(nullif(btrim(coalesce(p_note, '')), ''), 300));
    return jsonb_build_object('ok', true, 'period_end', v_end);
end;
$$;

create or replace function public.admin_revoke_pro(p_user uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
    if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
    update public.subscriptions set current_period_end = now(), updated_at = now()
     where user_id = p_user and current_period_end > now();
    return found;
end;
$$;

-- Orders + active subscriptions for the admin page. Display names and a short id
-- only; no e-mail addresses.
create or replace function public.admin_billing_overview(p_status text default 'open')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
    if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
    if p_status not in ('open', 'all') then raise exception 'invalid status' using errcode = '22023'; end if;
    return jsonb_build_object(
        'orders', coalesce((
            select jsonb_agg(o order by o.created_at desc)
              from (
                select po.id, po.code, po.months, po.amount_vnd, po.source, po.status, po.user_reported_at, po.created_at,
                       po.expires_at, po.paid_at, po.period_end, po.admin_note, po.user_id,
                       coalesce(p.display_name, 'Người học') as display_name, left(po.user_id::text, 8) as user_ref
                  from public.payment_orders po
                  left join public.profiles p on p.id = po.user_id
                 where p_status = 'all' or po.status in ('pending', 'expired')
                 order by po.created_at desc
                 limit 200
              ) o
        ), '[]'::jsonb),
        'subscriptions', coalesce((
            select jsonb_agg(jsonb_build_object('user_id', s.user_id, 'display_name', coalesce(p.display_name, 'Người học'),
                                                'user_ref', left(s.user_id::text, 8), 'current_period_end', s.current_period_end)
                             order by s.current_period_end)
              from public.subscriptions s join public.profiles p on p.id = s.user_id
             where s.current_period_end > now()
        ), '[]'::jsonb),
        'revenue_30d_vnd', (select coalesce(sum(amount_vnd), 0) from public.payment_orders where status = 'paid' and paid_at > now() - interval '30 days')
    );
end;
$$;

revoke execute on function public.current_user_is_pro() from public, anon;
revoke execute on function public.get_my_plan() from public, anon;
revoke execute on function public.create_payment_order(int) from public, anon;
revoke execute on function public.report_payment_sent(uuid) from public, anon;
revoke execute on function public.cancel_payment_order(uuid) from public, anon;
revoke execute on function public.admin_confirm_payment(uuid, text) from public, anon;
revoke execute on function public.admin_cancel_payment(uuid, text) from public, anon;
revoke execute on function public.admin_grant_pro(text, int, text) from public, anon;
revoke execute on function public.admin_revoke_pro(uuid) from public, anon;
revoke execute on function public.admin_billing_overview(text) from public, anon;
grant execute on function public.current_user_is_pro() to authenticated;
grant execute on function public.get_my_plan() to authenticated;
grant execute on function public.create_payment_order(int) to authenticated;
grant execute on function public.report_payment_sent(uuid) to authenticated;
grant execute on function public.cancel_payment_order(uuid) to authenticated;
grant execute on function public.admin_confirm_payment(uuid, text) to authenticated;
grant execute on function public.admin_cancel_payment(uuid, text) to authenticated;
grant execute on function public.admin_grant_pro(text, int, text) to authenticated;
grant execute on function public.admin_revoke_pro(uuid) to authenticated;
grant execute on function public.admin_billing_overview(text) to authenticated;

-- =========================================================================
-- 4. Web Push subscriptions and reminders
-- =========================================================================
create table public.push_subscriptions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles (id) on delete cascade,
    -- Only well-known browser push services: the server POSTs to this URL.
    endpoint text not null check (
        char_length(endpoint) <= 1000
        and endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.apple\.com)/'
    ),
    p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{86,88}$'),
    auth text not null check (auth ~ '^[A-Za-z0-9_-]{21,24}$'),
    user_agent text check (char_length(user_agent) <= 200),
    created_at timestamptz not null default now(),
    last_success_at timestamptz,
    failure_count int not null default 0,
    unique (user_id, endpoint)
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

create or replace function public.limit_push_subscriptions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if (select count(*) from public.push_subscriptions where user_id = new.user_id) >= 10 then
        raise exception 'push_subscription_limit' using errcode = '23514';
    end if;
    return new;
end;
$$;
create trigger push_subscriptions_limit before insert on public.push_subscriptions
    for each row execute function public.limit_push_subscriptions();
revoke execute on function public.limit_push_subscriptions() from public, anon, authenticated;

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
create policy push_select_own on public.push_subscriptions for select to authenticated using ((select auth.uid()) = user_id);
create policy push_insert_own on public.push_subscriptions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy push_delete_own on public.push_subscriptions for delete to authenticated using ((select auth.uid()) = user_id);
grant select, delete on public.push_subscriptions to authenticated;
grant insert (user_id, endpoint, p256dh, auth, user_agent) on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;

-- Called hourly by the dispatcher. Claims users whose local reminder hour is now,
-- who have not studied today and were not reminded today. Claiming is atomic, so
-- overlapping runs never send twice.
create or replace function public.claim_due_reminders(p_limit int default 200)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
    with zones as (select name from pg_catalog.pg_timezone_names),
    candidates as (
        select s.user_id, case when z.name is not null then s.timezone else 'Asia/Ho_Chi_Minh' end as zone, s.reminder_hour, s.last_reminder_on
          from public.user_settings s
          left join zones z on z.name = s.timezone
         where s.reminder_enabled
           and exists (select 1 from public.push_subscriptions ps where ps.user_id = s.user_id)
    ),
    due as (
        select c.user_id, (now() at time zone c.zone)::date as local_day
          from candidates c
         where extract(hour from now() at time zone c.zone) = c.reminder_hour
           and c.last_reminder_on is distinct from (now() at time zone c.zone)::date
           and not exists (
               select 1 from public.learning_progress p
                where p.user_id = c.user_id
                  and p.occurred_at >= ((now() at time zone c.zone)::date)::timestamp at time zone c.zone
           )
         order by c.user_id
         limit greatest(1, least(p_limit, 1000))
    ),
    claimed as (
        update public.user_settings s
           set last_reminder_on = due.local_day
          from due
         where s.user_id = due.user_id and s.last_reminder_on is distinct from due.local_day
        returning s.user_id
    ),
    -- At most 3 most recently registered devices per user, so one run stays within
    -- the Workers free-plan subrequest budget.
    subs as (
        select ps.*, row_number() over (partition by ps.user_id order by ps.created_at desc) as n
          from public.push_subscriptions ps join claimed on claimed.user_id = ps.user_id
    )
    select coalesce(jsonb_agg(jsonb_build_object(
               'id', s.id, 'user_id', s.user_id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth,
               'words_due', (select count(*) from public.user_vocabulary uv where uv.user_id = s.user_id and uv.due_at <= now())
           )), '[]'::jsonb)
      from subs s
     where s.n <= 3;
$$;

-- One call per dispatch run: [{"id": uuid, "status": http status}, …]
create or replace function public.record_push_results(p_results jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    r record;
begin
    if jsonb_typeof(p_results) <> 'array' or jsonb_array_length(p_results) > 500 then
        raise exception 'invalid results' using errcode = '22023';
    end if;
    for r in select (e ->> 'id')::uuid as id, (e ->> 'status')::int as status from jsonb_array_elements(p_results) e loop
        if r.status in (404, 410) then
            delete from public.push_subscriptions where id = r.id;
        elsif r.status between 200 and 299 then
            update public.push_subscriptions set last_success_at = now(), failure_count = 0 where id = r.id;
        else
            update public.push_subscriptions set failure_count = failure_count + 1 where id = r.id;
            delete from public.push_subscriptions where id = r.id and failure_count >= 10;
        end if;
    end loop;
end;
$$;

-- At most one test notification per user per minute.
create or replace function public.claim_push_test(p_user uuid)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $$
    update public.user_settings set last_push_test_at = now()
     where user_id = p_user and (last_push_test_at is null or last_push_test_at < now() - interval '1 minute')
    returning true;
$$;

revoke execute on function public.claim_due_reminders(int) from public, anon, authenticated;
revoke execute on function public.record_push_results(jsonb) from public, anon, authenticated;
revoke execute on function public.claim_push_test(uuid) from public, anon, authenticated;
grant execute on function public.claim_due_reminders(int) to service_role;
grant execute on function public.record_push_results(jsonb) to service_role;
grant execute on function public.claim_push_test(uuid) to service_role;

-- =========================================================================
-- 5. Voice journal sync (Supabase Storage, private bucket)
-- =========================================================================
-- A metadata row must exist before its file can be uploaded; the row count is
-- capped per user (20 free, 60 Pro), which caps storage at ~0.6 MB per clip.
create table public.voice_clips (
    id uuid primary key,
    user_id uuid not null references public.profiles (id) on delete cascade,
    sentence text not null check (char_length(btrim(sentence)) between 1 and 300),
    recorded_at timestamptz not null,
    size_bytes int not null check (size_bytes between 1 and 600000),
    storage_path text not null unique,
    created_at timestamptz not null default now(),
    check (storage_path = user_id::text || '/' || id::text || '.wav')
);
create index voice_clips_user_idx on public.voice_clips (user_id, recorded_at desc);

create or replace function public.limit_voice_clips()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_limit int := case when public.is_pro(new.user_id) then 60 else 20 end;
begin
    perform pg_advisory_xact_lock(hashtextextended('clips:' || new.user_id::text, 0));
    if (select count(*) from public.voice_clips where user_id = new.user_id) >= v_limit then
        raise exception 'voice_clip_limit:%', v_limit using errcode = '23514';
    end if;
    return new;
end;
$$;
create trigger voice_clips_limit before insert on public.voice_clips
    for each row execute function public.limit_voice_clips();
revoke execute on function public.limit_voice_clips() from public, anon, authenticated;

alter table public.voice_clips enable row level security;
revoke all on public.voice_clips from anon, authenticated;
create policy voice_clips_select_own on public.voice_clips for select to authenticated using ((select auth.uid()) = user_id);
create policy voice_clips_insert_own on public.voice_clips for insert to authenticated with check ((select auth.uid()) = user_id);
create policy voice_clips_delete_own on public.voice_clips for delete to authenticated using ((select auth.uid()) = user_id);
grant select, delete on public.voice_clips to authenticated;
grant insert (id, user_id, sentence, recorded_at, size_bytes, storage_path) on public.voice_clips to authenticated;
grant all on public.voice_clips to service_role;

-- Storage objects. Guarded so the migration also runs where the storage schema
-- is absent; on Supabase it always exists.
do $$
begin
    if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
        raise notice 'storage schema not found; skipping voice-journal bucket';
        return;
    end if;
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('voice-journal', 'voice-journal', false, 600000, array['audio/wav'])
    on conflict (id) do update
        set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

    execute 'drop policy if exists voice_journal_select on storage.objects';
    execute 'drop policy if exists voice_journal_insert on storage.objects';
    execute 'drop policy if exists voice_journal_delete on storage.objects';
    execute $p$
        create policy voice_journal_select on storage.objects for select to authenticated
        using (bucket_id = 'voice-journal' and (storage.foldername(name))[1] = (select auth.uid())::text)
    $p$;
    execute $p$
        create policy voice_journal_insert on storage.objects for insert to authenticated
        with check (
            bucket_id = 'voice-journal'
            and (storage.foldername(name))[1] = (select auth.uid())::text
            and exists (
                select 1 from public.voice_clips c
                 where c.storage_path = storage.objects.name and c.user_id = (select auth.uid())
            )
        )
    $p$;
    execute $p$
        create policy voice_journal_delete on storage.objects for delete to authenticated
        using (bucket_id = 'voice-journal' and (storage.foldername(name))[1] = (select auth.uid())::text)
    $p$;
end;
$$;
