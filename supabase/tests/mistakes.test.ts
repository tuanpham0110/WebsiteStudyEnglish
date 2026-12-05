import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asUser, createTestDb, createUser, expectDbError, type Db } from './harness';

let db: Db;
const A = '50000000-0000-4000-8000-00000000000a';
const B = '50000000-0000-4000-8000-00000000000b';
let conversation: string;
const correction = (hasErrors: unknown, corrected = 'I went to Hue yesterday') =>
    JSON.stringify({ hasErrors, original: 'I go to Hue yesterday', corrected, explanation: 'Quá khứ đơn', example: '' });

const cards = async (user: string) =>
    (await db.query<{ id: number; message_id: string | null; exercise_id: string | null; status: string; due_at: Date }>(
        `select id, message_id, exercise_id, status, due_at from public.mistake_cards where user_id = $1 order by id`,
        [user],
    )).rows;
const sendMessage = (user: string, correctionJson: string | null) =>
    asUser(db, user, (q) =>
        q.query<{ id: string }>(`insert into public.messages (conversation_id, user_id, role, content, correction) values ($1, $2, 'user', 'I go to Hue yesterday', $3::jsonb) returning id`, [
            conversation,
            user,
            correctionJson,
        ]),
    ).then((r) => r.rows[0].id);
const attempt = (user: string, exerciseId: string, correct: boolean, skill = 'grammar') =>
    asUser(db, user, (q) =>
        q.query(`insert into public.exercise_attempts (user_id, exercise_id, skill, is_correct) values ($1, $2, $3, $4)`, [user, exerciseId, skill, correct]),
    );

beforeAll(async () => {
    db = await createTestDb();
    await createUser(db, A, 'a@test.example', 'An');
    await createUser(db, B, 'b@test.example', 'Bình');
    conversation = (await db.query<{ id: string }>(`insert into public.conversations (user_id) values ($1) returning id`, [A])).rows[0].id;
});
afterAll(async () => {
    await db?.close();
});

describe('cards from chat corrections', () => {
    it('creates one card per corrected message and ignores correct or malformed ones', async () => {
        const wrong = await sendMessage(A, correction(true));
        await sendMessage(A, correction(false));
        await sendMessage(A, correction('yes'));
        await sendMessage(A, '[1, 2]');
        await sendMessage(A, null);
        await sendMessage(A, correction(true, '   '));
        expect((await cards(A)).map((c) => c.message_id)).toEqual([wrong]);
    });

    it('captures a correction added later (the server writes it after the reply) only once', async () => {
        const id = await sendMessage(A, null);
        await asUser(db, A, (q) => q.query(`update public.messages set correction = $2::jsonb where id = $1`, [id, correction(true)]));
        await asUser(db, A, (q) => q.query(`update public.messages set correction = $2::jsonb where id = $1`, [id, correction(true, 'I went to Hue.')]));
        expect((await cards(A)).filter((c) => c.message_id === id)).toHaveLength(1);
    });

    it('removes the card with its message', async () => {
        const id = await sendMessage(A, correction(true));
        await asUser(db, A, (q) => q.query(`delete from public.messages where id = $1`, [id]));
        expect((await cards(A)).some((c) => c.message_id === id)).toBe(false);
    });
});

describe('cards from exercises', () => {
    it('captures wrong answers to stand-alone questions only', async () => {
        await attempt(A, 'present-simple-1', false);
        await attempt(A, 'present-simple-3', true);
        await attempt(A, 'present-simple-6', false, 'placement');
        const comprehension = (await db.query<{ id: string }>(`select id from public.exercises where type = 'comprehension' limit 1`)).rows[0];
        if (comprehension) await attempt(A, comprehension.id, false, 'reading');
        expect((await cards(A)).filter((c) => c.exercise_id).map((c) => c.exercise_id)).toEqual(['present-simple-1']);
    });

    it('brings a reviewed card back when the question is answered wrong again', async () => {
        await db.query(`update public.mistake_cards set status = 'mastered', due_at = now() + interval '30 days' where exercise_id = 'present-simple-1'`);
        await attempt(A, 'present-simple-1', false);
        const [card] = (await cards(A)).filter((c) => c.exercise_id === 'present-simple-1');
        expect(card.status).toBe('review');
        expect(card.due_at.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
        expect((await cards(A)).filter((c) => c.exercise_id === 'present-simple-1')).toHaveLength(1);
    });
});

describe('access', () => {
    it('lets the owner review and delete cards, nobody else, and no one insert them directly', async () => {
        const [card] = await cards(A);
        // B sees nothing and changes nothing.
        expect((await asUser(db, B, (q) => q.query(`select * from public.mistake_cards`))).rows).toHaveLength(0);
        expect((await asUser(db, B, (q) => q.query(`update public.mistake_cards set due_at = now() where id = $1 returning id`, [card.id]))).rows).toHaveLength(0);
        expect((await asUser(db, B, (q) => q.query(`delete from public.mistake_cards where id = $1 returning id`, [card.id]))).rows).toHaveLength(0);
        await expectDbError(asUser(db, A, (q) => q.query(`insert into public.mistake_cards (user_id, exercise_id) values ($1, 'past-simple-1')`, [A])), /permission denied/);
        // Only the schedule can be changed.
        await expectDbError(asUser(db, A, (q) => q.query(`update public.mistake_cards set user_id = $2 where id = $1`, [card.id, B])), /permission denied/);
        const updated = await asUser(db, A, (q) =>
            q.query(`update public.mistake_cards set status = 'review', repetitions = 1, due_at = now() + interval '1 day', last_reviewed_at = now() where id = $1 returning id`, [card.id]),
        );
        expect(updated.rows).toHaveLength(1);
        await asUser(db, A, (q) => q.query(`delete from public.mistake_cards where id = $1`, [card.id]));
        expect((await cards(A)).some((c) => c.id === card.id)).toBe(false);
    });

    it('stops collecting at 2000 cards', async () => {
        await db.query(`insert into public.mistake_cards (user_id, exercise_id)
            select $1, id from public.exercises where type not in ('comprehension', 'dictation', 'placement') limit 1`, [B]);
        // Fill B's notebook with chat cards up to the cap.
        const convB = (await db.query<{ id: string }>(`insert into public.conversations (user_id) values ($1) returning id`, [B])).rows[0].id;
        await db.query(
            `insert into public.messages (conversation_id, user_id, role, content, correction)
             select $1, $2, 'user', 'x', $3::jsonb from generate_series(1, 1999)`,
            [convB, B, correction(true)],
        );
        expect(await cards(B)).toHaveLength(2000);
        await db.query(`insert into public.messages (conversation_id, user_id, role, content, correction) values ($1, $2, 'user', 'x', $3::jsonb)`, [convB, B, correction(true)]);
        expect(await cards(B)).toHaveLength(2000);
    });
});
