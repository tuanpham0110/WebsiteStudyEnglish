import { describe, expect, it } from 'vitest';
import type { ExerciseRow } from '@/lib/answers';
import { dailySteps, dayKey, estimateMinutes, markDone, markFinished, pickLesson, readDone, readFinished, standaloneExercises, topicOfDay } from './plan';

const lesson = (id: string, level: 'A1' | 'A2' | 'B1' | 'B2', sort_order = 0) => ({ id, level, sort_order });
const lessons = [lesson('b1-a', 'B1', 1), lesson('b1-b', 'B1', 2), lesson('a2-a', 'A2', 1), lesson('b2-a', 'B2', 1), lesson('a1-a', 'A1', 1)];

describe('pickLesson', () => {
    it('takes the first unfinished lesson at the learner level', () => {
        expect(pickLesson(lessons, new Map(), 'B1')?.id).toBe('b1-a');
        expect(pickLesson(lessons, new Map([['b1-a', 90]]), 'B1')?.id).toBe('b1-b');
    });
    it('moves to the nearest level (lower first on a tie) when the level is done', () => {
        const done = new Map<string, number | null>([['b1-a', 90], ['b1-b', 85]]);
        expect(pickLesson(lessons, done, 'B1')?.id).toBe('a2-a');
        done.set('a2-a', 100);
        expect(pickLesson(lessons, done, 'B1')?.id).toBe('b2-a');
    });
    it('repeats the weakest lesson once everything is finished', () => {
        const done = new Map<string, number | null>(lessons.map((l) => [l.id, 90]));
        done.set('a2-a', 40);
        expect(pickLesson(lessons, done, 'B1')?.id).toBe('a2-a');
        done.set('b2-a', null); // finished without a score
        expect(pickLesson(lessons, done, 'B1')?.id).toBe('b2-a');
    });
    it('returns null without lessons', () => {
        expect(pickLesson([], new Map(), 'B1')).toBeNull();
    });
});

describe('session shape', () => {
    const ex = (id: string, type: ExerciseRow['type']) => ({ id, type }) as ExerciseRow;
    it('keeps at most 5 stand-alone questions', () => {
        const list = [ex('c', 'comprehension'), ex('d', 'dictation'), ...Array.from({ length: 7 }, (_, i) => ex(`m${i}`, 'multiple_choice'))];
        expect(standaloneExercises(list).map((e) => e.id)).toEqual(['m0', 'm1', 'm2', 'm3', 'm4']);
    });
    it('skips empty steps but always offers speaking', () => {
        expect(dailySteps({ words: 0, mistakes: 0, exercises: 0 })).toEqual(['speaking']);
        expect(dailySteps({ words: 3, mistakes: 0, exercises: 5 })).toEqual(['words', 'exercises', 'speaking']);
    });
    it('estimates about 10 minutes for a full session', () => {
        expect(estimateMinutes({ words: 10, mistakes: 5, exercises: 5 })).toBe(13);
        expect(estimateMinutes({ words: 0, mistakes: 0, exercises: 0 })).toBe(2);
    });
});

describe('progress for the day', () => {
    const memory = () => {
        const data = new Map<string, string>();
        return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    };
    it('uses the Vietnam calendar day', () => {
        // 18:30 UTC is already the next day in Vietnam (UTC+7).
        expect(dayKey(new Date('2026-12-06T18:30:00Z'))).toBe('2026-12-07');
        expect(dayKey(new Date('2026-12-06T16:30:00Z'))).toBe('2026-12-06');
    });
    it('remembers finished steps for today only, per user', () => {
        const store = memory();
        const today = new Date('2026-12-06T03:00:00Z');
        markDone('u1', 'words', store, today);
        markDone('u1', 'words', store, today);
        expect(markDone('u1', 'exercises', store, today)).toEqual(['words', 'exercises']);
        expect(readDone('u2', store, today)).toEqual([]);
        expect(readDone('u1', store, new Date('2026-12-07T03:00:00Z'))).toEqual([]);
    });
    it('marks the session finished for today without losing finished steps', () => {
        const store = memory();
        const today = new Date('2026-12-06T03:00:00Z');
        markDone('u1', 'words', store, today);
        expect(readFinished('u1', store, today)).toBe(false);
        markFinished('u1', store, today);
        expect(readFinished('u1', store, today)).toBe(true);
        expect(readDone('u1', store, today)).toEqual(['words']);
        markDone('u1', 'speaking', store, today);
        expect(readFinished('u1', store, today)).toBe(true);
        expect(readFinished('u1', store, new Date('2026-12-07T03:00:00Z'))).toBe(false);
    });
    it('suggests a different speaking topic on consecutive days', () => {
        const a = topicOfDay(new Date('2026-12-06T03:00:00Z'));
        const b = topicOfDay(new Date('2026-12-07T03:00:00Z'));
        expect(a).not.toBe(b);
        expect(a).not.toBe('Free talk');
    });
    it('ignores corrupted storage', () => {
        const store = memory();
        store.setItem('englishai.daily.v1.u1', '{not json');
        expect(readDone('u1', store)).toEqual([]);
        store.setItem('englishai.daily.v1.u1', JSON.stringify({ day: dayKey(), done: ['words', 'hack'] }));
        expect(readDone('u1', store)).toEqual(['words']);
    });
});
