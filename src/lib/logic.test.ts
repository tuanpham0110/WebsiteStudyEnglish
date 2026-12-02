import { describe, expect, it } from 'vitest';
import { gradeExercise, isAcceptedAnswer, type ExerciseRow } from './answers';
import { diffWords } from './diff';
import { buildPlan, estimateLevel, suggestNext, type DashboardStats } from './recommendations';
import { cardFor, formatInterval, getScheduler, previewLabels, reviewCard, type FsrsScheduler, type StoredSrs } from './fsrs';
import { alignWords, matchScore, normalizeWords } from './text-compare';
import { base64ToInt16, encodeWav, int16ToBase64 } from './audio/pcm';


const now = new Date('2026-10-10T00:00:00Z');
const row = (patch: Partial<StoredSrs> = {}): StoredSrs => ({
    fsrs_card: null, ease_factor: 2.5, interval_days: 0, repetitions: 0, lapses: 0,
    due_at: now.toISOString(), last_reviewed_at: null, created_at: '2026-10-01T00:00:00Z', ...patch,
});

describe('FSRS scheduling', () => {
    it('recovers malformed stored cards and normalizes invalid retention', async () => {
        const scheduler = await getScheduler(Number.NaN);
        expect(scheduler).toBe(await getScheduler(0.9));
        for (const invalid of [{}, { stability: -1, dueAt: 'invalid' }, []]) {
            const next = reviewCard(scheduler, cardFor(scheduler, row({ fsrs_card: invalid })), 2, now);
            expect(next.repetitions).toBe(1);
            expect(Number.isFinite(Date.parse(next.due_at))).toBe(true);
        }
    });
    it('round-trips complete stored cards without losing their scheduling state', async () => {
        const scheduler = await getScheduler();
        const reviewed = reviewCard(scheduler, cardFor(scheduler, row()), 2, now);
        const restored = cardFor(scheduler, row({ fsrs_card: JSON.parse(JSON.stringify(reviewed.fsrs_card)) }));
        expect(restored).toEqual(reviewed.fsrs_card);
    });
    it('grows intervals on successful recall and stores a JSON-safe card', async () => {
        const s = await getScheduler(0.9);
        const first = reviewCard(s, cardFor(s, row()), 2, now);
        expect(first.repetitions).toBe(1);
        expect(first.status).not.toBe('mastered');
        const stored = JSON.parse(JSON.stringify(first.fsrs_card));
        const later = new Date(first.due_at);
        const second = reviewCard(s, cardFor(s, row({ fsrs_card: stored })), 2, later);
        expect(Date.parse(second.due_at) - later.getTime()).toBeGreaterThan(Date.parse(first.due_at) - now.getTime());
    });

    it('brings a forgotten word back the same day and counts the lapse', async () => {
        const s = await getScheduler(0.9);
        const learned = reviewCard(s, cardFor(s, row()), 3, now);
        const due = new Date(learned.due_at);
        const forgot = reviewCard(s, cardFor(s, row({ fsrs_card: JSON.parse(JSON.stringify(learned.fsrs_card)) })), 0, due);
        expect(forgot.lapses).toBe(1);
        expect(Date.parse(forgot.due_at) - due.getTime()).toBeLessThan(86_400_000);
        expect(forgot.status).toBe('learning');
    });

    it('replays old SM-2 history and keeps the existing due date', async () => {
        const s = await getScheduler(0.9);
        const card = cardFor(s, row({ repetitions: 2, interval_days: 3, due_at: '2026-10-12T00:00:00.000Z' }), [
            { rating: 2, reviewed_at: '2026-10-02T00:00:00Z' },
            { rating: 2, reviewed_at: '2026-10-03T00:00:00Z' },
        ]);
        expect(card.reps).toBe(2);
        expect(card.dueAt.toISOString()).toBe('2026-10-12T00:00:00.000Z');
        // No history: estimate from the SM-2 interval.
        const estimated = cardFor(s, row({ repetitions: 4, interval_days: 12, due_at: now.toISOString() }));
        expect(estimated.stability).toBe(12);
        expect(() => reviewCard(s, estimated, 2, now)).not.toThrow();
    });

    it('asks for more reviews when the retention target is higher', async () => {
        const low = await getScheduler(0.8);
        const high = await getScheduler(0.95);
        const base = (s: FsrsScheduler) => reviewCard(s, cardFor(s, row()), 2, now);
        expect(Date.parse(base(high).due_at)).toBeLessThan(Date.parse(base(low).due_at));
        expect(previewLabels(high, cardFor(high, row()), now)[0]).toMatch(/phút/);
        expect(formatInterval(45 * 86_400_000)).toBe('2 tháng');
    });
});

describe('transcript comparison (not acoustic scoring)', () => {
    it('normalises case, punctuation and contractions', () => {
        expect(normalizeWords("I'm FINE, thanks!")).toEqual(['i', 'am', 'fine', 'thanks']);
    });

    it('detects missing and misrecognised words', () => {
        const a = alignWords('I think this is the third time', 'I tink this is third time');
        expect(a.filter((x) => x.kind === 'substitution')).toEqual([{ kind: 'substitution', expected: 'think', heard: 'tink' }]);
        expect(a.filter((x) => x.kind === 'missing')).toEqual([{ kind: 'missing', expected: 'the' }]);
        expect(matchScore(a)).toBe(71);
    });

    it('gives 100 for a perfect transcript and 0 for silence', () => {
        expect(matchScore(alignWords('Thank you for everything.', 'thank you for everything'))).toBe(100);
        expect(matchScore(alignWords('Thank you', ''))).toBe(0);
    });
});

describe('writing diff', () => {
    it('marks removed and added words', () => {
        const parts = diffWords('I am write a letter', 'I am writing a letter');
        expect(parts.filter((p) => p.type === 'removed').map((p) => p.text.trim())).toEqual(['write']);
        expect(parts.filter((p) => p.type === 'added').map((p) => p.text.trim())).toEqual(['writing']);
        expect(parts.map((p) => (p.type === 'removed' ? '' : p.text)).join('')).toBe('I am writing a letter');
    });
});

describe('exercise grading', () => {
    const base: Omit<ExerciseRow, 'type' | 'data' | 'answer'> = {
        id: 'x',
        lesson_id: 'l',
        level: 'A1',
        prompt: '',
        explanation_vi: null,
        explanation_en: null,
        sort_order: 0,
    };
    it('accepts answers regardless of case, curly quotes and final punctuation', () => {
        expect(isAcceptedAnswer("  Don’t work. ", ["don't work"])).toBe(true);
        expect(isAcceptedAnswer('', [''])).toBe(false);
    });
    it('grades each exercise type', () => {
        expect(gradeExercise({ ...base, type: 'multiple_choice', data: { options: ['a', 'b'] }, answer: { index: 1 } }, { index: 1 })).toBe(true);
        expect(gradeExercise({ ...base, type: 'fill_blank', data: {}, answer: { accepted: ['goes'] } }, { text: 'Goes' })).toBe(true);
        expect(
            gradeExercise({ ...base, type: 'reorder', data: { tokens: [] }, answer: { sentence: 'he never eats meat' } }, { order: ['He', 'never', 'eats', 'meat'] }),
        ).toBe(true);
        expect(gradeExercise({ ...base, type: 'error_correction', data: {}, answer: { accepted: ['I go.'] } }, { text: 'I goes' })).toBe(false);
    });
});

describe('placement & recommendation logic (rule-based)', () => {
    it('estimates the highest level reached without gaps', () => {
        const r = (level: 'A1' | 'A2' | 'B1' | 'B2', correct: boolean) => ({ level, correct });
        expect(
            estimateLevel([r('A1', true), r('A1', true), r('A2', true), r('A2', false), r('A2', true), r('B1', false), r('B1', false), r('B2', true)]).level,
        ).toBe('A2');
        expect(estimateLevel([r('A1', false), r('A1', false)]).level).toBe('A1');
    });

    it('builds a plan that fits the daily time and goals', () => {
        const plan = buildPlan({ level: 'B1', goals: ['interview'], dailyMinutes: 20, focusSkills: ['writing'] });
        expect(plan.map((p) => p.skill)).toEqual(['speaking', 'writing', 'vocabulary', 'roleplay']);
        expect(plan[0].minutes).toBe(7);
    });

    it('suggests due reviews first and speaking after a break', () => {
        const stats = {
            words_due: 4,
            words_total: 30,
            recent: [],
            skill_accuracy: { grammar: { total: 10, correct: 5 } },
            today_seconds: 0,
            by_activity: {},
            conversations: 2,
        } as unknown as DashboardStats;
        const s = suggestNext(stats, { dailyMinutes: 15, focusSkills: ['listening'] });
        expect(s[0].title).toContain('Ôn 4 từ');
        expect(s.map((x) => x.to)).toContain('/app/speaking');
        expect(s.map((x) => x.to)).toContain('/app/grammar');
    });
});

describe('PCM helpers', () => {
    it('round-trips base64 PCM and writes a valid WAV header', () => {
        const pcm = new Int16Array([0, 1, -1, 32767, -32768]);
        expect(Array.from(base64ToInt16(int16ToBase64(pcm)))).toEqual(Array.from(pcm));
        const wav = encodeWav(pcm, 16000);
        expect(new TextDecoder().decode(wav.slice(0, 4))).toBe('RIFF');
        expect(new DataView(wav.buffer).getUint32(24, true)).toBe(16000);
        expect(wav.length).toBe(44 + pcm.length * 2);
    });
});
