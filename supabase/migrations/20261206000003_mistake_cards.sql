-- Mistake notebook: every AI correction in chat and every wrongly answered
-- exercise becomes a spaced-repetition card (FSRS, same columns as vocabulary).
-- Cards point at their source, so deleting a conversation or an exercise also
-- deletes its cards; nothing is copied.

create table public.mistake_cards (
    id bigint generated always as identity primary key,
    user_id uuid not null references public.profiles (id) on delete cascade,
    message_id uuid references public.messages (id) on delete cascade,
    exercise_id text references public.exercises (id) on delete cascade,
    status text not null default 'learning' check (status in ('learning', 'review', 'mastered')),
    interval_days int not null default 0 check (interval_days between 0 and 3650),
    repetitions int not null default 0 check (repetitions between 0 and 10000),
    lapses int not null default 0 check (lapses between 0 and 10000),
    due_at timestamptz not null default now(),
    last_reviewed_at timestamptz,
    fsrs_card jsonb check (fsrs_card is null or pg_column_size(fsrs_card) < 2000),
    created_at timestamptz not null default now(),
    check (num_nonnulls(message_id, exercise_id) = 1)
);
-- A message has one owner, so one card per message.
create unique index mistake_cards_message_idx on public.mistake_cards (message_id) where message_id is not null;
create unique index mistake_cards_exercise_idx on public.mistake_cards (user_id, exercise_id) where exercise_id is not null;
create index mistake_cards_exercise_fk_idx on public.mistake_cards (exercise_id) where exercise_id is not null;
create index mistake_cards_due_idx on public.mistake_cards (user_id, due_at);

alter table public.mistake_cards enable row level security;
revoke all on public.mistake_cards from anon, authenticated;
create policy mistake_cards_select_own on public.mistake_cards for select to authenticated
    using ((select auth.uid()) = user_id);
create policy mistake_cards_update_own on public.mistake_cards for update to authenticated
    using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy mistake_cards_delete_own on public.mistake_cards for delete to authenticated
    using ((select auth.uid()) = user_id);
-- Cards are created by the triggers below; users only review or remove them.
grant select, delete on public.mistake_cards to authenticated;
grant update (status, interval_days, repetitions, lapses, due_at, last_reviewed_at, fsrs_card) on public.mistake_cards to authenticated;
grant all on public.mistake_cards to service_role;

-- Keeps the notebook (and the review queue) bounded.
create or replace function public.mistake_card_room(p_user uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
    select count(*) < 2000 from public.mistake_cards where user_id = p_user;
$$;
revoke execute on function public.mistake_card_room(uuid) from public, anon, authenticated;

-- A chat message the AI corrected. Users can write `correction` themselves, so
-- the JSON is read defensively (text comparison, no casts that could fail).
create or replace function public.capture_chat_mistake()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if new.role = 'user'
       and new.correction ->> 'hasErrors' = 'true'
       and coalesce(btrim(new.correction ->> 'corrected'), '') <> ''
       and (tg_op = 'INSERT' or old.correction is distinct from new.correction)
       and public.mistake_card_room(new.user_id) then
        insert into public.mistake_cards (user_id, message_id) values (new.user_id, new.id)
        on conflict (message_id) where message_id is not null do nothing;
    end if;
    return null;
end;
$$;
revoke execute on function public.capture_chat_mistake() from public, anon, authenticated;
create trigger messages_capture_mistake
    after insert or update of correction on public.messages
    for each row execute function public.capture_chat_mistake();

-- A wrong answer to an exercise that can be shown on its own: questions about a
-- passage or a recording (comprehension, dictation) and placement items are left out.
-- Answering an existing card wrong again brings it back for review now.
create or replace function public.capture_exercise_mistake()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if new.is_correct or new.exercise_id is null or new.skill = 'placement' then
        return null;
    end if;
    if not exists (
        select 1 from public.exercises e
         where e.id = new.exercise_id and e.type not in ('comprehension', 'dictation', 'placement')
    ) then
        return null;
    end if;
    update public.mistake_cards
       set due_at = least(due_at, now()),
           status = case when status = 'mastered' then 'review' else status end
     where user_id = new.user_id and exercise_id = new.exercise_id;
    if not found and public.mistake_card_room(new.user_id) then
        insert into public.mistake_cards (user_id, exercise_id) values (new.user_id, new.exercise_id)
        on conflict (user_id, exercise_id) where exercise_id is not null do nothing;
    end if;
    return null;
end;
$$;
revoke execute on function public.capture_exercise_mistake() from public, anon, authenticated;
create trigger exercise_attempts_capture_mistake
    after insert on public.exercise_attempts
    for each row execute function public.capture_exercise_mistake();

-- Existing mistakes from the last 60 days (at most 200 per user and source),
-- due now so the first review starts with them.
insert into public.mistake_cards (user_id, message_id, created_at)
select user_id, id, created_at
  from (
        select m.user_id, m.id, m.created_at, row_number() over (partition by m.user_id order by m.created_at desc) as n
          from public.messages m
         where m.role = 'user'
           and m.correction ->> 'hasErrors' = 'true'
           and coalesce(btrim(m.correction ->> 'corrected'), '') <> ''
           and m.created_at > now() - interval '60 days'
       ) recent
 where n <= 200
on conflict do nothing;

-- Exercises whose latest answer (last 60 days) was wrong.
insert into public.mistake_cards (user_id, exercise_id, created_at)
select user_id, exercise_id, created_at
  from (
        select latest.*, row_number() over (partition by latest.user_id order by latest.created_at desc) as n
          from (
                select distinct on (a.user_id, a.exercise_id) a.user_id, a.exercise_id, a.is_correct, a.created_at
                  from public.exercise_attempts a
                  join public.exercises e on e.id = a.exercise_id
                 where a.created_at > now() - interval '60 days'
                   and a.skill <> 'placement'
                   and e.type not in ('comprehension', 'dictation', 'placement')
                 order by a.user_id, a.exercise_id, a.created_at desc
               ) latest
         where not latest.is_correct
       ) recent
 where n <= 200
on conflict do nothing;
