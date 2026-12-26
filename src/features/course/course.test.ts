import { describe, expect, it } from 'vitest';
import { correctAnswerText, gradeExercise, punctuate, type ExerciseResponse } from '@/lib/answers';
import { IRREGULAR_VERBS, PATTERNS, verbQuiz } from '@/features/grammar/irregular';
// @ts-expect-error -- plain JavaScript build script
import { content } from '../../../scripts/content-rows.mjs';
// @ts-expect-error -- plain JavaScript content
import { units as sourceUnits } from '../../../content/course.mjs';
import { COURSE_UNITS } from './CourseCard';
import { nextUnit, stages, units, words } from './data';
import { buildPractice, letterHint } from './practice';

/** Repeatable random numbers, so a failure can be reproduced. */
function seeded(seed: number) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
}

describe('course data', () => {
    it('matches content/course.mjs (re-run scripts/generate-seed.mjs after editing it)', () => {
        expect(units).toEqual(sourceUnits);
        expect(units).toHaveLength(COURSE_UNITS);
        expect(new Set(units.map((u) => u.id)).size).toBe(units.length);
    });

    it('every unit is complete and only links to things that exist', () => {
        const grammar = new Set((content.lessons as { id: string; kind: string }[]).filter((l) => l.kind === 'grammar').map((l) => l.id));
        for (const u of units) {
            expect(u.id, u.id).toMatch(/^course-/);
            expect(stages.some((s) => s.id === u.stage), u.id).toBe(true);
            expect(u.words.length, u.id).toBeGreaterThanOrEqual(6);
            expect(u.sentences.length, u.id).toBeGreaterThanOrEqual(4);
            expect(u.dialogue.length, u.id).toBeGreaterThanOrEqual(2);
            expect(u.mistake, u.id).toHaveLength(3);
            for (const w of u.words) expect(words[w], `${u.id}: ${w}`).toBeDefined();
            if (u.grammar) expect(grammar.has(u.grammar), `${u.id}: ${u.grammar}`).toBe(true);
        }
    });

    it('suggests the first unfinished unit', () => {
        expect(nextUnit(new Map())?.id).toBe(units[0].id);
        expect(nextUnit(new Map([[units[0].id, 80]]))?.id).toBe(units[1].id);
        expect(nextUnit(new Map(units.map((u) => [u.id, 100])))).toBeNull();
    });
});

describe('course practice', () => {
    for (const audio of [true, false]) {
        it(`always builds answerable questions (${audio ? 'with' : 'without'} sound)`, () => {
            for (const unit of units) {
                for (let seed = 1; seed <= 15; seed++) {
                    const items = buildPractice(unit, { audio, random: seeded(seed) });
                    expect(new Set(items.map((i) => i.exercise.id)).size).toBe(items.length);
                    if (!audio) expect(items.some((i) => i.listen)).toBe(false);
                    for (const { exercise: e } of items) {
                        const label = `${unit.id} ${e.type} ${e.prompt}`;
                        let response: ExerciseResponse;
                        if (e.data.options) {
                            expect(e.data.options, label).toHaveLength(4);
                            expect(new Set(e.data.options.map((o) => o.toLowerCase())).size, label).toBe(4);
                            response = { index: e.answer.index };
                        } else if (e.data.tokens) {
                            expect([...e.data.tokens].sort(), label).toEqual(e.answer.sentence!.split(' ').sort());
                            expect(e.data.tokens.join(' '), label).not.toBe(e.answer.sentence);
                            response = { order: e.answer.sentence!.split(' ') };
                        } else response = { text: e.answer.accepted![0] };
                        expect(gradeExercise(e, response), label).toBe(true);
                        if (e.type === 'error_correction') expect(gradeExercise(e, { text: e.prompt }), label).toBe(false);
                    }
                }
            }
        });
    }

    it('mixes in words from earlier units, but not in the first one', () => {
        const reviews = (i: number) => buildPractice(units[i], { random: seeded(3) }).filter((x) => x.exercise.id.includes('-review-')).length;
        expect(reviews(0)).toBe(0);
        expect(reviews(5)).toBe(3);
    });

    it('gives a first-letter hint', () => {
        expect(letterHint('good morning')).toBe('g _ _ _   m _ _ _ _ _ _');
    });
});

describe('punctuate', () => {
    it('ends questions with a question mark and statements with a full stop', () => {
        expect(punctuate('where do you live')).toBe('Where do you live?');
        expect(punctuate('when I was young I lived here')).toBe('When I was young I lived here.');
        expect(punctuate('Is it yours?')).toBe('Is it yours?');
        const e = buildPractice(units[0], { random: seeded(1) }).find((i) => i.exercise.type === 'reorder')!.exercise;
        expect(correctAnswerText(e)).toMatch(/[.?!]$/);
    });
});

describe('irregular verbs', () => {
    it('has complete, unique rows and every verb belongs to exactly one pattern', () => {
        expect(new Set(IRREGULAR_VERBS.map((v) => v.base)).size).toBe(IRREGULAR_VERBS.length);
        for (const v of IRREGULAR_VERBS) {
            expect(Boolean(v.past && v.participle && v.vi), v.base).toBe(true);
            expect(PATTERNS.filter((p) => p.id !== 'all' && p.test(v)).length, v.base).toBe(1);
        }
    });

    it('accepts either variant', () => {
        const learn = IRREGULAR_VERBS.filter((v) => v.base === 'learn');
        const [q] = verbQuiz(learn);
        expect(gradeExercise(q, { text: 'learnt' })).toBe(true);
        expect(gradeExercise(q, { text: 'learned' })).toBe(true);
    });
});
