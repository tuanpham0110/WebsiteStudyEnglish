-- Derive readiness from Storage, never from a client-controlled flag. Existing
-- reservations stay pending until an object exists; quotas count every row.
create or replace function public.list_my_voice_clips()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
    if (select auth.uid()) is null then
        raise exception 'not authenticated' using errcode = '42501';
    end if;
    if to_regclass('storage.objects') is null then
        return (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('sync_status', 'pending') order by c.recorded_at desc, c.id), '[]'::jsonb)
            from (select id, sentence, recorded_at, size_bytes, storage_path from public.voice_clips where user_id = (select auth.uid())) c);
    end if;
    return (select coalesce(jsonb_agg(to_jsonb(c) order by c.recorded_at desc, c.id), '[]'::jsonb)
        from (select v.id, v.sentence, v.recorded_at, v.size_bytes, v.storage_path,
            case when exists (select 1 from storage.objects o where o.bucket_id = 'voice-journal' and o.name = v.storage_path)
                then 'ready' else 'pending' end as sync_status
            from public.voice_clips v where v.user_id = (select auth.uid())) c);
end;
$$;
revoke all on function public.list_my_voice_clips() from public, anon;
grant execute on function public.list_my_voice_clips() to authenticated;
