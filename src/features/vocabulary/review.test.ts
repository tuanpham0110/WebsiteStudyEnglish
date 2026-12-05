import { describe, expect, it, vi } from 'vitest';
import { getScheduler } from '@/lib/fsrs';
import { submitReview, type ReviewRpcArgs, type TrackedWord } from './api';

const word: TrackedWord = {
    vocabulary_id: 'v1',
    status: 'learning',
    is_favorite: false,
    ease_factor: 2.5,
    interval_days: 0,
    repetitions: 0,
    lapses: 0,
    due_at: '2026-12-01T00:00:00.000Z',
    last_reviewed_at: null,
    created_at: '2026-11-30T00:00:00.000Z',
    fsrs_card: null,
    vocabulary: {
        id: 'v1', owner_id: null, word: 'deadline', part_of_speech: 'noun', ipa: null, meaning_vi: 'hạn chót',
        definition_en: null, example_en: null, example_vi: null, level: 'B1', topic: 'work',
    },
};

async function run(overrides: Partial<Parameters<typeof submitReview>[0]> & { results: ({ ok: boolean; reason?: 'conflict' | 'not_found' } | null)[] }) {
    const calls: ReviewRpcArgs[] = [];
    const results = [...overrides.results];
    const fetchSchedule = vi.fn(async () => ({ ...word, repetitions: 1, last_reviewed_at: '2026-12-05T10:00:00.123456+00:00', status: 'learning' as const }));
    const fetchHistory = vi.fn(async () => [{ rating: 2, reviewed_at: '2026-12-05T10:00:00Z' }]);
    const promise = submitReview({
        scheduler: await getScheduler(0.9),
        entry: word,
        rating: 2,
        mode: 'quiz',
        rpc: async (args) => {
            calls.push(args);
            return results.shift() ?? null;
        },
        fetchSchedule,
        fetchHistory,
        ...overrides,
    });
    return { promise, calls, fetchSchedule, fetchHistory };
}

describe('submitReview', () => {
    it('sends the schedule, the rating and the value it was computed from', async () => {
        const { promise, calls, fetchSchedule } = await run({ results: [{ ok: true }] });
        const next = await promise;
        expect(calls).toHaveLength(1);
        expect(calls[0]).toMatchObject({ p_vocabulary_id: 'v1', p_expected_last_reviewed_at: null, p_rating: 2, p_mode: 'quiz', p_repetitions: 1 });
        expect(calls[0].p_reviewed_at).toBe(next.last_reviewed_at);
        expect(fetchSchedule).not.toHaveBeenCalled();
    });

    it('starts from this tab’s newer copy instead of a stale snapshot', async () => {
        const cached = { ...word, repetitions: 3, last_reviewed_at: '2026-12-04T00:00:00.000Z', fsrs_card: null };
        const { promise, calls } = await run({ cached, results: [{ ok: true }] });
        await promise;
        expect(calls[0].p_expected_last_reviewed_at).toBe('2026-12-04T00:00:00.000Z');
    });

    it('re-applies the rating on the fresh row after a concurrent review', async () => {
        const { promise, calls, fetchSchedule, fetchHistory } = await run({ results: [{ ok: false, reason: 'conflict' }, { ok: true }] });
        await promise;
        expect(fetchSchedule).toHaveBeenCalledTimes(1);
        expect(calls).toHaveLength(2);
        expect(calls[1].p_expected_last_reviewed_at).toBe('2026-12-05T10:00:00.123456+00:00');
        // The fresh row was reviewed before FSRS: its saved ratings are replayed.
        expect(fetchHistory).toHaveBeenCalledTimes(1);
        expect(calls[1].p_repetitions).toBe(2);
    });

    it('gives up after a second conflict and when the word is no longer tracked', async () => {
        const twice = await run({ results: [{ ok: false, reason: 'conflict' }, { ok: false, reason: 'conflict' }] });
        await expect(twice.promise).rejects.toThrow('vừa được ôn ở nơi khác');
        expect(twice.calls).toHaveLength(2);

        const gone = await run({ results: [{ ok: false, reason: 'not_found' }] });
        await expect(gone.promise).rejects.toThrow('không còn trong sổ từ');
        expect(gone.calls).toHaveLength(1);
    });
});
