import { describe, expect, it } from 'vitest';
import { getScenario } from '@shared/roleplay';
import { gradeExercise } from '@/lib/answers';
import { wrapText } from './card';
import { LUCKS, TET_QUIZ, TET_WORDS, WISHES } from './content';
import { collection, luckOf, meaningChoices, openEnvelope, readLucks } from './luck';

const store = (initial: Record<string, string> = {}) => {
    const data = new Map(Object.entries(initial));
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};
const day = (n: number) => new Date(Date.UTC(2027, 1, n, 5));

describe('hái lộc', () => {
    it('gives one saying a day and keeps the first pick', () => {
        const s = store();
        const first = openEnvelope('u', s, day(6), () => 0);
        const again = openEnvelope('u', s, day(6), () => 0.9);
        expect(again).toEqual(first);
        expect(luckOf(readLucks('u', s), '2027-02-06')?.id).toBe(LUCKS[0].id);
        expect(readLucks('someone-else', s)).toEqual({});
    });

    it('changes day at midnight in Vietnam', () => {
        const s = store();
        openEnvelope('u', s, new Date('2027-02-05T16:59:00Z'), () => 0);
        openEnvelope('u', s, new Date('2027-02-05T17:00:00Z'), () => 0);
        expect(Object.keys(readLucks('u', s))).toEqual(['2027-02-05', '2027-02-06']);
    });

    it('finds every saying before repeating one', () => {
        const s = store();
        for (let i = 1; i <= LUCKS.length; i++) openEnvelope('u', s, day(i), () => 0.5);
        expect(collection(readLucks('u', s))).toHaveLength(LUCKS.length);
        const after = openEnvelope('u', s, day(LUCKS.length + 1), () => 0.999);
        expect(collection(after)).toHaveLength(LUCKS.length);
    });

    it('ignores damaged storage and still works when storage is blocked', () => {
        expect(readLucks('u', store({ 'englishai.tet-luck.v1.u': '{bad' }))).toEqual({});
        expect(readLucks('u', store({ 'englishai.tet-luck.v1.u': '{"2027-02-06":"unknown","x":"rome"}' }))).toEqual({});
        const blocked = { getItem: () => null, setItem: () => { throw new Error('blocked'); } };
        expect(luckOf(openEnvelope('u', blocked, day(6), () => 0), '2027-02-06')).toBe(LUCKS[0]);
    });

    it('offers four different meanings including the right one', () => {
        for (const l of LUCKS) {
            const choices = meaningChoices(l);
            expect(new Set(choices).size).toBe(4);
            expect(choices).toContain(l.vi);
        }
    });
});

describe('content', () => {
    it('has unique ids and words, and wishes that fit the card', () => {
        expect(new Set(LUCKS.map((l) => l.id)).size).toBe(LUCKS.length);
        expect(new Set(TET_WORDS.map((w) => w.word)).size).toBe(TET_WORDS.length);
        for (const w of WISHES) expect(w.en.length).toBeLessThanOrEqual(180);
    });

    it('every quiz question accepts its own answer', () => {
        for (const q of TET_QUIZ) {
            const response = q.type === 'multiple_choice' ? { index: q.answer.index } : q.type === 'reorder' ? { order: q.answer.sentence!.split(' ') } : { text: q.answer.accepted![0] };
            expect(gradeExercise(q, response), q.id).toBe(true);
            if (q.type === 'reorder') expect([...q.data.tokens!].sort()).toEqual(q.answer.sentence!.split(' ').sort());
            if (q.data.options) expect(q.data.options[q.answer.index!]).toBeTruthy();
        }
    });

    it('links to an existing roleplay scenario', () => expect(getScenario('tet-visit')).toBeDefined());
});

describe('wrapText', () => {
    it('breaks on spaces and cuts words longer than a line', () => {
        expect(wrapText('one two three', 7)).toEqual(['one two', 'three']);
        expect(wrapText('abcdefghij k', 4)).toEqual(['abcd', 'efgh', 'ij k']);
        expect(wrapText('   ', 5)).toEqual([]);
    });
});
