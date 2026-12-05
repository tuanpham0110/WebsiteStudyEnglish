import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asUser, createTestDb, createUser, expectDbError, type Db } from './harness';

let db: Db;
const id = (n: number) => `40000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ME = id(1);
const OTHER = id(2);

const code = async (user: string) => (await db.query<{ friend_code: string }>(`select friend_code from public.profiles where id = $1`, [user])).rows[0].friend_code;
const rpc = <T>(user: string, sql: string, params: unknown[] = []) =>
    asUser(db, user, (q) => q.query<{ r: T }>(sql, params)).then((r) => r.rows[0].r);
const send = async (from: string, to: string) => rpc<{ ok: boolean; reason?: string; status?: string }>(from, `select public.send_friend_request($1) as r`, [await code(to)]);
const cancel = (from: string, to: string) =>
    asUser(db, from, (q) => q.query(`delete from public.friendships where requester_id = $1 and addressee_id = $2`, [from, to]));
/** Make `user` friends with `count` new people directly (as the service would). */
async function befriend(user: string, first: number, count: number) {
    for (let n = first; n < first + count; n++) await createUser(db, id(n), `u${n}@test.example`, `U${n}`);
    await db.query(
        `insert into public.friendships (requester_id, addressee_id, status) select $1, ('40000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, 'accepted' from generate_series($2::int, $3::int) n`,
        [user, first, first + count - 1],
    );
}

beforeAll(async () => {
    db = await createTestDb();
    await createUser(db, ME, 'me@test.example', 'Me');
    await createUser(db, OTHER, 'other@test.example', 'Other');
});
afterAll(async () => {
    await db?.close();
});

describe('friend request limits', () => {
    it('does not let cancel-and-resend reach the same person more than 3 times a day', async () => {
        for (let i = 0; i < 3; i++) {
            expect(await send(ME, OTHER)).toMatchObject({ ok: true, status: 'pending' });
            await cancel(ME, OTHER);
        }
        expect(await send(ME, OTHER)).toMatchObject({ ok: false, reason: 'recently_sent' });
        // The ledger is not visible or editable by users.
        await expectDbError(asUser(db, ME, (q) => q.query(`delete from public.friend_request_log`)), /permission denied/);
        await expectDbError(asUser(db, ME, (q) => q.query(`select * from public.friend_request_log`)), /permission denied/);
    });

    it('keeps the hourly limit when requests are cancelled', async () => {
        await db.query(`delete from public.friend_request_log`);
        for (let n = 100; n < 121; n++) await createUser(db, id(n), `r${n}@test.example`, `R${n}`);
        for (let n = 100; n < 120; n++) {
            expect(await send(ME, id(n))).toMatchObject({ ok: true });
            await cancel(ME, id(n));
        }
        expect(await send(ME, id(120))).toMatchObject({ ok: false, reason: 'rate_limited' });
        // An hour later the limit is free again.
        await db.query(`update public.friend_request_log set created_at = created_at - interval '61 minutes'`);
        expect(await send(ME, id(120))).toMatchObject({ ok: true });
    });

    it('applies the 200-friend cap to the other person when accepting', async () => {
        const FULL = id(300);
        const ASKER = id(301);
        await createUser(db, FULL, 'full@test.example', 'Full');
        await createUser(db, ASKER, 'asker@test.example', 'Asker');
        await befriend(FULL, 400, 200);
        // ASKER asks FULL; FULL cannot accept with a full list.
        expect(await send(ASKER, FULL)).toMatchObject({ ok: true, status: 'pending' });
        await expectDbError(asUser(db, FULL, (q) => q.query(`select public.respond_friend_request($1, true)`, [ASKER])), /too_many_friends/);
        // FULL asks someone who already asked them: refused the same way.
        expect(await send(FULL, ASKER)).toMatchObject({ ok: false, reason: 'too_many_friends' });
        // From the other side: FULL's request to ASKER2 cannot be accepted by ASKER2.
        await db.query(`delete from public.friendships where requester_id = $1 and addressee_id = $2`, [ASKER, FULL]);
        await db.query(`insert into public.friendships (requester_id, addressee_id) values ($1, $2)`, [FULL, ASKER]);
        await expectDbError(asUser(db, ASKER, (q) => q.query(`select public.respond_friend_request($1, true)`, [FULL])), /their_friends_full/);
        expect(await send(ASKER, FULL)).toMatchObject({ ok: false, reason: 'their_friends_full' });
        // Declining still works.
        expect(await rpc(ASKER, `select public.respond_friend_request($1, false) as r`, [FULL])).toBe(true);
    });
});

describe('leaderboard ties', () => {
    it('returns at most 50 entries when many learners share the 50th place', async () => {
        await db.query(`update public.profiles set leaderboard_opt_in = true`);
        // 60 opted-in learners with the same XP this week.
        await db.query(
            `insert into public.learning_progress (user_id, activity, duration_seconds) select p.id, 'grammar', 600 from public.profiles p order by p.id limit 60`,
        );
        type Board = { entries: { rank: number; xp: number }[]; me: { rank: number | null } };
        const board = await rpc<Board>(ME, `select public.get_leaderboard('global', 0) as r`);
        expect(board.entries).toHaveLength(50);
        // Tied learners share rank 1.
        expect(new Set(board.entries.map((e) => e.rank))).toEqual(new Set([1]));
        expect(board.me.rank).toBe(1);
    });
});
