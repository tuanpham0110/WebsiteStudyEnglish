import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asAnon, asService, asUser, createTestDb, createUser, expectDbError, type Db } from './harness';

let db: Db;
const A = '60000000-0000-4000-8000-000000000001';
const B = '60000000-0000-4000-8000-000000000002';
beforeAll(async () => {
    db = await createTestDb();
    await createUser(db, A, 'hardening-a@example.com');
    await createUser(db, B, 'hardening-b@example.com');
});
afterAll(async () => { await db.close(); });

const start = (user: string, daily = 300, concurrent = 1) => asService(db, (q) => q.query<{
    r: { allowed: boolean; reason?: string; session_id: string; expires_at: string };
}>(`select public.start_voice_session($1, 'gemini', 'live', 'A2', null, null, 300, $2, 100, 10000, $3) as r`, [user, daily, concurrent])).then((r) => r.rows[0].r);
const expire = (id: string) => db.query(`update public.usage_logs set meta = meta || jsonb_build_object('lease_until', now() - interval '1 second') where meta ->> 'session_id' = $1 and kind = 'voice_session'`, [id]);

describe('realtime grants cannot be refunded by the client', () => {
    it('retains quota and concurrency after deleting an active session', async () => {
        const grant = await start(A);
        expect(grant.allowed).toBe(true);
        expect(Date.parse(grant.expires_at)).toBeGreaterThan(Date.now());
        await asUser(db, A, (q) => q.query(`delete from public.speaking_sessions where id = $1`, [grant.session_id]));
        expect(await start(A)).toMatchObject({ allowed: false, reason: 'session_active' });
        expect(await start(B)).toMatchObject({ allowed: false, reason: 'global_concurrent' });
        await expire(grant.session_id);
        expect(await start(A)).toMatchObject({ allowed: false, reason: 'user_daily_voice' });
    });
    it('early end and a forged token_error neither refund nor double-charge the reservation', async () => {
        const grant = await start(B);
        expect(grant.allowed).toBe(true);
        for (let i = 0; i < 2; i++) {
            await asService(db, (q) => q.query(`select public.finish_speaking_session($1, $2, 'failed', 'token_error')`, [B, grant.session_id]));
        }
        const usage = await asUser(db, B, (q) => q.query<{ r: { voice_seconds: number } }>(`select public.get_my_usage_today() as r`));
        expect(usage.rows[0].r.voice_seconds).toBe(300);
        expect(await start(B)).toMatchObject({ allowed: false, reason: 'session_active' });
        await expire(grant.session_id);
        expect(await start(B)).toMatchObject({ allowed: false, reason: 'user_daily_voice' });
    });
});

describe('voice object reservations', () => {
    const id = '60000000-0000-4000-8000-000000000010';
    const path = `${A}/${id}.wav`;
    it('requires file removal before metadata removal, preserving the storage quota', async () => {
        await asUser(db, A, async (q) => {
            await q.query(`insert into public.voice_clips(id,user_id,sentence,recorded_at,size_bytes,storage_path) values ($1,$2,'Hello',now(),1000,$3)`, [id, A, path]);
            await q.query(`insert into storage.objects(bucket_id,name,owner) values ('voice-journal',$1,$2)`, [path, A]);
        });
        await expectDbError(asUser(db, A, (q) => q.query(`delete from public.voice_clips where id = $1`, [id])), /voice_clip_file_exists/);
        const denied = await asUser(db, B, (q) => q.query<{ r: boolean }>(`select public.authorize_voice_clip_upload($1) as r`, [path]));
        expect(denied.rows[0].r).toBe(false);
        await asUser(db, A, async (q) => {
            await q.query(`delete from storage.objects where bucket_id = 'voice-journal' and name = $1`, [path]);
            expect((await q.query(`delete from public.voice_clips where id = $1`, [id])).affectedRows).toBe(1);
        });
        await expectDbError(asUser(db, A, (q) => q.query(`insert into storage.objects(bucket_id,name,owner) values ('voice-journal',$1,$2)`, [path,A])), /row-level security/);
    });
});

describe('atomic transcript writes', () => {
    it('allocates contiguous sequence numbers, rejects other owners and makes realtime end retries idempotent', async () => {
        const session = await start(A, 10000, 5);
        const lines = JSON.stringify([{ role: 'user', text: 'Hello' }, { role: 'assistant', text: 'Hi' }]);
        const append = (user: string) => asService(db, (q) => q.query(`select public.append_speaking_transcripts($1,$2,$3)`, [user,session.session_id,lines]));
        await expectDbError(append(B), /session not found/);
        await append(A);
        await append(A);
        const rows = await asUser(db, A, (q) => q.query<{ seq: number }>(`select seq from public.speaking_transcripts where session_id = $1 order by seq`, [session.session_id]));
        expect(rows.rows.map((r) => r.seq)).toEqual([0,1]);
        await expectDbError(asUser(db,A,(q) => q.query(`select public.append_speaking_transcripts($1,$2,$3)`, [A,session.session_id,lines])), /permission denied/);
        await expire(session.session_id);
    });
});

describe('fallback session rate limit', () => {
    it('keeps a durable rate record after session deletion and caps duration at the grant', async () => {
        const C = '60000000-0000-4000-8000-000000000003';
        await createUser(db,C,'hardening-c@example.com');
        const sql = `select public.create_fallback_session($1,'gemini+browser','text','A2',null,null,60,1) as id`;
        const row = await asService(db,(q) => q.query<{ id: string }>(sql,[C]));
        const id = row.rows[0].id;
        await db.query(`update public.speaking_sessions set started_at = now() - interval '1 hour' where id = $1`,[id]);
        const finished = await asService(db,(q) => q.query<{ r: { duration_seconds: number } }>(`select public.finish_speaking_session($1,$2,'completed') as r`,[C,id]));
        expect(finished.rows[0].r.duration_seconds).toBe(60);
        await asUser(db,C,(q) => q.query(`delete from public.speaking_sessions where id = $1`,[id]));
        await expectDbError(asService(db,(q) => q.query(sql,[C])), /fallback_rate_limited/);
        await expectDbError(asUser(db,C,(q) => q.query(sql,[C])), /permission denied/);
        await expectDbError(asAnon(db,(q) => q.query(sql,[C])), /permission denied/);
    });
});

describe('shared helper quota and push subscription cap', () => {
    it('counts assist and STT against the same daily budget shown in settings', async () => {
        const consume = (kind: string) => asService(db, (q) => q.query<{ r: { allowed: boolean; reason?: string } }>(
            `select public.consume_ai_quota($1,$2,1,1,1,100,10000,'gemini','text','{}',100) as r`, [B,kind],
        )).then((r) => r.rows[0].r);
        expect((await consume('assist')).allowed).toBe(true);
        expect(await consume('stt')).toMatchObject({ allowed: false, reason: 'user_daily' });
    });
    it('allows registering an existing device at the cap, but blocks an eleventh device', async () => {
        const sql = `insert into public.push_subscriptions(user_id,endpoint,p256dh,auth) values ($1,$2,$3,$4) on conflict(user_id,endpoint) do nothing`;
        const add = (n: number) => asUser(db,A,(q) => q.query(sql,[A,`https://fcm.googleapis.com/device/${n}`,'B'.repeat(87),'A'.repeat(22)]));
        for (let n = 0; n < 10; n++) await add(n);
        await expect(add(0)).resolves.toBeDefined();
        await expectDbError(add(10),/push_subscription_limit/);
    });
});
