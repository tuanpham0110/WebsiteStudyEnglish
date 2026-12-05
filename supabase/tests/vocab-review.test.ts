import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { asAnon, asUser, createTestDb, createUser, expectDbError, type Db, type Q } from './harness';

let db: Db;
let word: string;
const A = '71000000-0000-4000-8000-000000000001';
const B = '71000000-0000-4000-8000-000000000002';

beforeAll(async () => {
    db = await createTestDb();
    await createUser(db, A, 'review-a@example.com');
    await createUser(db, B, 'review-b@example.com');
    word = (await db.query<{ id: string }>(`select id from public.vocabulary where owner_id is null order by word limit 1`)).rows[0].id;
});
beforeEach(async () => {
    await db.query(`delete from public.vocabulary_reviews`);
    await db.query(`delete from public.user_vocabulary`);
    await asUser(db, A, (q) => q.query(`insert into public.user_vocabulary (user_id, vocabulary_id) values ($1, $2)`, [A, word]));
});
afterAll(async () => {
    await db.close();
});

const REVIEWED_AT = '2026-12-06T08:00:00.000Z';
type Args = { expected: string | null; rating?: number; reviewedAt?: string; status?: string };
const review = (q: Q, a: Args) =>
    q
        .query<{ r: { ok: boolean; reason?: string } }>(
            `select public.review_vocabulary($1, $2, $3::jsonb, $4, $5, $6, $7, $8, $9, $10::smallint, $11) as r`,
            [word, a.expected, JSON.stringify({ state: 2, stability: 3.1 }), a.status ?? 'review', 3, 1, 0, '2026-12-09T08:00:00Z', a.reviewedAt ?? REVIEWED_AT, a.rating ?? 2, 'flashcard'],
        )
        .then((res) => res.rows[0].r);
const state = () =>
    db.query<{ last_reviewed_at: Date | null; interval_days: number; status: string; reviews: number }>(
        `select uv.last_reviewed_at, uv.interval_days, uv.status,
                (select count(*)::int from public.vocabulary_reviews r where r.user_id = uv.user_id) as reviews
           from public.user_vocabulary uv where uv.user_id = $1 and uv.vocabulary_id = $2`,
        [A, word],
    ).then((r) => r.rows[0]);

it('updates the schedule and logs the review together', async () => {
    expect(await asUser(db, A, (q) => review(q, { expected: null }))).toEqual({ ok: true });
    const s = await state();
    expect(s).toMatchObject({ interval_days: 3, status: 'review', reviews: 1 });
    expect(s.last_reviewed_at?.toISOString()).toBe(REVIEWED_AT);
    // The next review must name the value it read.
    expect(await asUser(db, A, (q) => review(q, { expected: REVIEWED_AT, reviewedAt: '2026-12-07T08:00:00.000Z' }))).toEqual({ ok: true });
    expect((await state()).reviews).toBe(2);
});

it('refuses a review computed from a stale schedule and writes nothing', async () => {
    await asUser(db, A, (q) => review(q, { expected: null }));
    // A second tab still holds the never-reviewed state.
    expect(await asUser(db, A, (q) => review(q, { expected: null, reviewedAt: '2026-12-06T09:00:00.000Z', status: 'learning' }))).toEqual({
        ok: false,
        reason: 'conflict',
    });
    const s = await state();
    expect(s).toMatchObject({ status: 'review', reviews: 1 });
    expect(s.last_reviewed_at?.toISOString()).toBe(REVIEWED_AT);
});

it('rolls back the schedule update when the review row is rejected', async () => {
    await expectDbError(asUser(db, A, (q) => review(q, { expected: null, rating: 7 })), /check constraint/);
    expect(await state()).toMatchObject({ last_reviewed_at: null, interval_days: 0, status: 'learning', reviews: 0 });
});

it('reports untracked words and never touches another user’s schedule', async () => {
    expect(await asUser(db, B, (q) => review(q, { expected: null }))).toEqual({ ok: false, reason: 'not_found' });
    expect(await state()).toMatchObject({ last_reviewed_at: null, reviews: 0 });
    expect((await db.query(`select count(*)::int as n from public.vocabulary_reviews where user_id = $1`, [B])).rows[0]).toEqual({ n: 0 });
});

it('denies anonymous callers', async () => {
    await expectDbError(asAnon(db, (q) => review(q, { expected: null })), /permission denied/);
});
