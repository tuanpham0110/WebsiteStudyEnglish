-- One vocabulary review = one transaction: the schedule update and the review log
-- row are written together, so a failure can no longer leave one without the other.
--
-- Optimistic concurrency: the update applies only if last_reviewed_at still equals
-- the value the client computed from. Another tab/device reviewing the same word in
-- between yields 'conflict' (nothing written) and the client recomputes from the
-- fresh row instead of overwriting it.
--
-- SECURITY INVOKER: row-level security and the column grants on user_vocabulary and
-- vocabulary_reviews still apply exactly as for direct writes.
create or replace function public.review_vocabulary(
    p_vocabulary_id uuid,
    p_expected_last_reviewed_at timestamptz,
    p_fsrs_card jsonb,
    p_status text,
    p_interval_days int,
    p_repetitions int,
    p_lapses int,
    p_due_at timestamptz,
    p_reviewed_at timestamptz,
    p_rating smallint,
    p_mode text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_uid uuid := (select auth.uid());
    v_updated int;
begin
    if v_uid is null then
        raise exception 'not authenticated' using errcode = '42501';
    end if;

    update public.user_vocabulary
       set fsrs_card = p_fsrs_card,
           status = p_status,
           interval_days = p_interval_days,
           repetitions = p_repetitions,
           lapses = p_lapses,
           due_at = p_due_at,
           last_reviewed_at = p_reviewed_at
     where user_id = v_uid
       and vocabulary_id = p_vocabulary_id
       and last_reviewed_at is not distinct from p_expected_last_reviewed_at;
    get diagnostics v_updated = row_count;

    if v_updated = 0 then
        if exists (select 1 from public.user_vocabulary where user_id = v_uid and vocabulary_id = p_vocabulary_id) then
            return jsonb_build_object('ok', false, 'reason', 'conflict');
        end if;
        return jsonb_build_object('ok', false, 'reason', 'not_found');
    end if;

    insert into public.vocabulary_reviews (user_id, vocabulary_id, rating, mode, interval_days)
    values (v_uid, p_vocabulary_id, p_rating, p_mode, p_interval_days);

    return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.review_vocabulary(uuid, timestamptz, jsonb, text, int, int, int, timestamptz, timestamptz, smallint, text) from public, anon;
grant execute on function public.review_vocabulary(uuid, timestamptz, jsonb, text, int, int, int, timestamptz, timestamptz, smallint, text) to authenticated;
