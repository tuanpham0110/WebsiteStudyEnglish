import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asAnon, asService, asUser, createTestDb, createUser, expectDbError, type Db } from './harness';

const ADMIN = '30000000-0000-4000-8000-000000000001';
const A = '30000000-0000-4000-8000-00000000000a';
const B = '30000000-0000-4000-8000-00000000000b';
const C = '30000000-0000-4000-8000-00000000000c';
let db: Db;

const code = async (id: string) => (await db.query<{ friend_code: string }>(`select friend_code from public.profiles where id = $1`, [id])).rows[0].friend_code;
const rpc = <T>(user: string, sql: string, params: unknown[] = []) =>
    asUser(db, user, (q) => q.query<{ r: T }>(sql, params)).then((r) => r.rows[0].r);

beforeAll(async () => {
    db = await createTestDb();
    await createUser(db, ADMIN, 'admin@test.example', 'Admin');
    await createUser(db, A, 'a@test.example', 'An');
    await createUser(db, B, 'b@test.example', 'Bình');
    await createUser(db, C, 'c@test.example', 'Chi');
    await db.query(`update public.profiles set role = 'admin' where id = $1`, [ADMIN]);
});
afterAll(async () => {
    await db?.close();
});

describe('friends', () => {
    it('gives every profile a unique friend code and lets users find each other only by code', async () => {
        const codes = await Promise.all([A, B, C].map(code));
        expect(new Set(codes).size).toBe(3);
        codes.forEach((c) => expect(c).toMatch(/^[A-HJ-NP-Z2-9]{8}$/));
        // Profiles of other people stay private.
        expect((await asUser(db, A, (q) => q.query(`select id from public.profiles where id = $1`, [B]))).rows).toHaveLength(0);
        expect(await rpc(A, `select public.send_friend_request('NOPE2345') as r`)).toMatchObject({ ok: false, reason: 'not_found' });
        expect(await rpc(A, `select public.send_friend_request($1) as r`, [await code(A)])).toMatchObject({ ok: false, reason: 'self' });
    });

    it('sends, lists and accepts a request; reverse requests auto-accept', async () => {
        expect(await rpc(A, `select public.send_friend_request($1) as r`, [(await code(B)).toLowerCase()])).toMatchObject({ ok: true, status: 'pending' });
        expect(await rpc(A, `select public.send_friend_request($1) as r`, [await code(B)])).toMatchObject({ ok: false, reason: 'already_pending' });
        const listB = await rpc<{ incoming: { user_id: string; display_name: string }[] }>(B, `select public.list_friends() as r`);
        expect(listB.incoming).toEqual([expect.objectContaining({ user_id: A, display_name: 'An' })]);
        // C cannot accept a request addressed to B.
        expect(await rpc(C, `select public.respond_friend_request($1, true) as r`, [A])).toBe(false);
        expect(await rpc(B, `select public.respond_friend_request($1, true) as r`, [A])).toBe(true);
        const listA = await rpc<{ friends: { display_name: string }[] }>(A, `select public.list_friends() as r`);
        expect(listA.friends.map((f) => f.display_name)).toEqual(['Bình']);

        await rpc(C, `select public.send_friend_request($1) as r`, [await code(A)]);
        expect(await rpc(A, `select public.send_friend_request($1) as r`, [await code(C)])).toMatchObject({ ok: true, status: 'accepted' });
    });

    it('lets either side remove a friendship but not insert or edit rows directly', async () => {
        await expectDbError(
            asUser(db, C, (q) => q.query(`insert into public.friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`, [C, B])),
            /permission denied/,
        );
        expect((await asUser(db, B, (q) => q.query(`select * from public.friendships`))).rows).toHaveLength(1);
        await asUser(db, C, (q) => q.query(`delete from public.friendships where $1 in (requester_id, addressee_id)`, [C]));
        expect((await db.query(`select * from public.friendships where $1 in (requester_id, addressee_id)`, [C])).rows).toHaveLength(0);
        await expectDbError(asAnon(db, (q) => q.query(`select public.list_friends()`)), /permission denied/);
    });
});

describe('weekly leaderboard', () => {
    it('ranks only opted-in users globally, shows friends regardless, and caps daily XP', async () => {
        // A studies 300 minutes today: counted as 120.
        await asUser(db, A, (q) => q.query(`insert into public.learning_progress (user_id, activity, duration_seconds) values ($1, 'grammar', 3600), ($1, 'reading', 3600), ($1, 'chat', 3600), ($1, 'chat', 3600), ($1, 'chat', 3600)`, [A]));
        await asUser(db, B, (q) => q.query(`insert into public.learning_progress (user_id, activity, duration_seconds) values ($1, 'grammar', 600)`, [B]));
        await asUser(db, B, (q) => q.query(`insert into public.exercise_attempts (user_id, skill, is_correct) select $1, 'grammar', true from generate_series(1, 3)`, [B]));

        type Board = { entries: { display_name: string; xp: number; rank: number; is_me: boolean }[]; me: { xp: number; rank: number | null; opted_in: boolean } };
        let global = await rpc<Board>(A, `select public.get_leaderboard('global', 0) as r`);
        expect(global.entries).toEqual([]);
        expect(global.me).toEqual({ xp: 120, rank: null, opted_in: false });

        await asUser(db, A, (q) => q.query(`update public.profiles set leaderboard_opt_in = true where id = $1`, [A]));
        global = await rpc<Board>(B, `select public.get_leaderboard('global', 0) as r`);
        expect(global.entries).toEqual([expect.objectContaining({ display_name: 'An', xp: 120, rank: 1, is_me: false })]);
        expect(global.me).toMatchObject({ xp: 16, rank: null });

        const friends = await rpc<Board>(B, `select public.get_leaderboard('friends', 0) as r`);
        expect(friends.entries.map((e) => [e.display_name, e.xp, e.is_me])).toEqual([
            ['An', 120, false],
            ['Bình', 16, true],
        ]);
        expect(friends.me.rank).toBe(2);
        // Last week is empty.
        expect((await rpc<Board>(B, `select public.get_leaderboard('friends', 1) as r`)).entries.every((e) => e.xp === 0)).toBe(true);
        await expectDbError(asUser(db, A, (q) => q.query(`select public.xp_between(now(), now())`)), /permission denied/);
    });
});

describe('Pro plan by bank transfer', () => {
    it('refuses orders until an admin enables billing with bank details', async () => {
        expect(await rpc(A, `select public.create_payment_order(1) as r`)).toMatchObject({ ok: false, reason: 'billing_disabled' });
        expect((await asUser(db, A, (q) => q.query(`update public.billing_settings set enabled = true returning id`))).rows).toHaveLength(0);
        await expectDbError(
            asUser(db, ADMIN, (q) => q.query(`update public.billing_settings set enabled = true`)),
            /check constraint/,
        );
        await asUser(db, ADMIN, (q) =>
            q.query(`update public.billing_settings set enabled = true, bank_bin = '970416', bank_name = 'ACB', account_number = '257678859', account_name = 'NGUYEN VAN A'`),
        );
    });

    it('prices orders on the server, limits pending orders and lets admins confirm', async () => {
        type Order = { ok: boolean; reason?: string; order: { id: string; code: string; amount_vnd: number; status: string } };
        const first = await rpc<Order>(A, `select public.create_payment_order(3) as r`);
        expect(first.order).toMatchObject({ amount_vnd: 147000, status: 'pending' });
        expect(first.order.code).toMatch(/^EAI[A-HJ-NP-Z2-9]{6}$/);
        await expectDbError(asUser(db, A, (q) => q.query(`update public.payment_orders set status = 'paid'`)), /permission denied/);
        await expectDbError(asUser(db, A, (q) => q.query(`select public.admin_confirm_payment($1)`, [first.order.id])), /forbidden/);
        expect((await asUser(db, B, (q) => q.query(`select id from public.payment_orders`))).rows).toHaveLength(0);
        expect(await rpc(A, `select public.report_payment_sent($1) as r`, [first.order.id])).toBe(true);

        await rpc(A, `select public.create_payment_order(1) as r`);
        await rpc(A, `select public.create_payment_order(1) as r`);
        expect(await rpc(A, `select public.create_payment_order(1) as r`)).toMatchObject({ ok: false, reason: 'too_many_pending' });

        expect(await rpc(A, `select public.get_my_plan() as r`)).toMatchObject({ plan: 'free', billing_enabled: true });
        const confirmed = await rpc<{ ok: boolean; period_end: string }>(ADMIN, `select public.admin_confirm_payment($1, 'VCB 12/01') as r`, [first.order.id]);
        expect(confirmed.ok).toBe(true);
        const months = (Date.parse(confirmed.period_end) - Date.now()) / (30 * 86_400_000);
        expect(months).toBeGreaterThan(2.9);
        expect(await rpc(A, `select public.get_my_plan() as r`)).toMatchObject({ plan: 'pro' });
        expect(await rpc(ADMIN, `select public.admin_confirm_payment($1) as r`, [first.order.id])).toMatchObject({ ok: false, reason: 'not_pending' });
        const overview = await rpc<{ subscriptions: { display_name: string }[]; revenue_30d_vnd: number }>(ADMIN, `select public.admin_billing_overview('all') as r`);
        expect(overview.subscriptions.map((s) => s.display_name)).toEqual(['An']);
        expect(overview.revenue_30d_vnd).toBe(147000);
    });

    it('grants and revokes complimentary Pro by friend code', async () => {
        expect(await rpc(ADMIN, `select public.admin_grant_pro($1, 1) as r`, [await code(C)])).toMatchObject({ ok: true });
        const isPro = (user: string) => asService(db, (q) => q.query<{ r: boolean }>(`select public.is_pro($1) as r`, [user])).then((r) => r.rows[0].r);
        expect(await isPro(C)).toBe(true);
        expect(await rpc(ADMIN, `select public.admin_revoke_pro($1) as r`, [C])).toBe(true);
        expect(await isPro(C)).toBe(false);
        await expectDbError(asUser(db, A, (q) => q.query(`select public.is_pro($1)`, [C])), /permission denied/);
    });
});

describe('push reminders', () => {
    const endpoint = 'https://fcm.googleapis.com/fcm/send/abc123';
    const p256dh = 'B' + 'A'.repeat(86);
    const auth = 'A'.repeat(22);

    it('only accepts known push services and caps subscriptions per user', async () => {
        await expectDbError(
            asUser(db, B, (q) => q.query(`insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://evil.example/x', $2, $3)`, [B, p256dh, auth])),
            /check constraint/,
        );
        await expectDbError(
            asUser(db, B, (q) => q.query(`insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, $2, $3, $4)`, [A, endpoint, p256dh, auth])),
            /row-level security/,
        );
        await asUser(db, B, (q) => q.query(`insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, $2, $3, $4)`, [B, endpoint, p256dh, auth]));
    });

    it('claims a reminder once per local day, only at the chosen hour and only if the user has not studied', async () => {
        const hour = (await db.query<{ h: number }>(`select extract(hour from now() at time zone 'Asia/Ho_Chi_Minh')::int as h`)).rows[0].h;
        await asUser(db, B, (q) => q.query(`update public.user_settings set reminder_enabled = true, reminder_hour = $2, timezone = 'Asia/Ho_Chi_Minh' where user_id = $1`, [B, (hour + 1) % 24]));
        const claim = () => asService(db, (q) => q.query<{ r: { user_id: string }[] }>(`select public.claim_due_reminders(100) as r`)).then((r) => r.rows[0].r);
        expect(await claim()).toEqual([]);

        // B studied today (earlier test): no reminder even at the right hour.
        await asUser(db, B, (q) => q.query(`update public.user_settings set reminder_hour = $2 where user_id = $1`, [B, hour]));
        expect(await claim()).toEqual([]);

        await db.query(`delete from public.learning_progress where user_id = $1`, [B]);
        const first = await claim();
        expect(first).toEqual([expect.objectContaining({ user_id: B, endpoint })]);
        expect(await claim()).toEqual([]);
        await expectDbError(asUser(db, B, (q) => q.query(`select public.claim_due_reminders(1)`)), /permission denied/);
    });

    it('advances across batches when more users are due than p_limit', async () => {
        const hour = (await db.query<{ h: number }>(`select extract(hour from now() at time zone 'Asia/Ho_Chi_Minh')::int as h`)).rows[0].h;
        const epC = 'https://fcm.googleapis.com/fcm/send/user-c';
        await asUser(db, C, (q) => q.query(`insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, $2, $3, $4)`, [C, epC, p256dh, auth]));
        await asUser(db, B, (q) => q.query(`update public.user_settings set reminder_enabled = true, reminder_hour = $2, timezone = 'Asia/Ho_Chi_Minh' where user_id = $1`, [B, hour]));
        await asUser(db, C, (q) => q.query(`update public.user_settings set reminder_enabled = true, reminder_hour = $2, timezone = 'Asia/Ho_Chi_Minh' where user_id = $1`, [C, hour]));
        await db.query(`update public.user_settings set last_reminder_on = null where user_id in ($1, $2)`, [B, C]);

        const claimOne = () => asService(db, (q) => q.query<{ r: { user_id: string }[] }>(`select public.claim_due_reminders(1) as r`)).then((r) => r.rows[0].r);
        const batch1 = await claimOne();
        const batch2 = await claimOne();
        const batch3 = await claimOne();
        expect(batch1.map((x) => x.user_id)).toEqual([B]);
        expect(batch2.map((x) => x.user_id)).toEqual([C]);
        expect(batch3).toEqual([]);
        await db.query(`delete from public.push_subscriptions where user_id = $1`, [C]);
    });

    it('drops subscriptions the push service reports as gone and rate-limits test pushes', async () => {
        const id = (await db.query<{ id: string }>(`select id from public.push_subscriptions where user_id = $1`, [B])).rows[0].id;
        const record = (status: number) => asService(db, (q) => q.query(`select public.record_push_results($1)`, [JSON.stringify([{ id, status }])]));
        await record(201);
        expect((await db.query(`select 1 from public.push_subscriptions where id = $1 and last_success_at is not null`, [id])).rows).toHaveLength(1);
        await record(410);
        expect((await db.query(`select 1 from public.push_subscriptions where id = $1`, [id])).rows).toHaveLength(0);

        const test = () => asService(db, (q) => q.query<{ r: boolean | null }>(`select public.claim_push_test($1) as r`, [B])).then((r) => r.rows[0].r);
        expect(await test()).toBe(true);
        expect(await test()).toBeNull();
    });
});

describe('voice journal sync', () => {
    const clip = (user: string, id: string) => ({ sql: `insert into public.voice_clips (id, user_id, sentence, recorded_at, size_bytes, storage_path) values ($1, $2, 'Hello', now(), 1000, $3)`, params: [id, user, `${user}/${id}.wav`] });
    const uuid = (n: number) => `40000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

    it('creates a private bucket and only accepts uploads that match the owner’s metadata row', async () => {
        expect((await db.query<{ public: boolean }>(`select public from storage.buckets where id = 'voice-journal'`)).rows[0].public).toBe(false);
        const upload = (user: string, name: string) => asUser(db, user, (q) => q.query(`insert into storage.objects (bucket_id, name, owner) values ('voice-journal', $1, $2)`, [name, user]));

        await expectDbError(upload(B, `${B}/${uuid(1)}.wav`), /row-level security/);
        const c = clip(B, uuid(1));
        await asUser(db, B, (q) => q.query(c.sql, c.params));
        await upload(B, `${B}/${uuid(1)}.wav`);
        await expectDbError(upload(A, `${B}/${uuid(1)}-copy.wav`), /row-level security/);
        expect((await asUser(db, A, (q) => q.query(`select name from storage.objects`))).rows).toHaveLength(0);
        expect((await asUser(db, B, (q) => q.query(`select name from storage.objects`))).rows).toHaveLength(1);
        // Path must be <owner>/<id>.wav.
        await expectDbError(asUser(db, B, (q) => q.query(clip(B, uuid(2)).sql, [uuid(2), B, `${A}/${uuid(2)}.wav`])), /check constraint/);
    });

    it('caps clips at 20 for free accounts and 60 for Pro', async () => {
        for (let n = 2; n <= 20; n++) {
            const c = clip(B, uuid(n));
            await asUser(db, B, (q) => q.query(c.sql, c.params));
        }
        const extra = clip(B, uuid(21));
        const retry = clip(B, uuid(1));
        await asUser(db, B, (q) => q.query(`${retry.sql} on conflict(id) do nothing`, retry.params));
        await expectDbError(asUser(db, B, (q) => q.query(extra.sql, extra.params)), /voice_clip_limit:20/);
        await rpc(ADMIN, `select public.admin_grant_pro($1, 1) as r`, [await code(B)]);
        await asUser(db, B, (q) => q.query(extra.sql, extra.params));
    });
});

describe('FSRS columns', () => {
    it('lets the owner store FSRS state and desired retention within bounds', async () => {
        await asUser(db, A, (q) => q.query(`insert into public.user_vocabulary (user_id, vocabulary_id, fsrs_card) select $1, id, '{"stability": 3.2, "difficulty": 5}' from public.vocabulary where owner_id is null limit 1`, [A]));
        await asUser(db, A, (q) => q.query(`update public.user_settings set desired_retention = 0.85 where user_id = $1`, [A]));
        await expectDbError(asUser(db, A, (q) => q.query(`update public.user_settings set desired_retention = 0.99 where user_id = $1`, [A])), /check constraint/);
        await expectDbError(asUser(db, A, (q) => q.query(`update public.user_settings set last_reminder_on = current_date where user_id = $1`, [A])), /permission denied/);
    });
});
