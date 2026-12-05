// "Today's lesson": a ~10-minute session built by rules from the learner's own
// data (no AI call): due words, due mistakes, a few grammar questions and an
// optional speaking prompt.
import { LEVELS, SPEAKING_TOPICS, type Level } from '@shared/constants';
import type { ExerciseRow } from '@/lib/answers';

export const MAX_WORDS = 10;
export const MAX_MISTAKES = 5;
export const MAX_EXERCISES = 5;

export type DailyStep = 'words' | 'mistakes' | 'exercises' | 'speaking';
type LessonLike = { id: string; level: Level; sort_order: number };

/**
 * The grammar lesson to practise: the first unfinished lesson at the learner's
 * level, then the nearest level; when all are finished, the one with the lowest
 * best score (a null score counts as 0).
 */
export function pickLesson<L extends LessonLike>(lessons: L[], completed: Map<string, number | null>, level: Level): L | null {
    if (lessons.length === 0) return null;
    const rank = LEVELS.indexOf(level);
    const distance = (l: L) => Math.abs(LEVELS.indexOf(l.level) - rank);
    const byCloseness = [...lessons].sort((a, b) => distance(a) - distance(b) || LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.sort_order - b.sort_order);
    const unfinished = byCloseness.find((l) => !completed.has(l.id));
    if (unfinished) return unfinished;
    return byCloseness.reduce((worst, l) => ((completed.get(l.id) ?? 0) < (completed.get(worst.id) ?? 0) ? l : worst));
}

/** Questions that make sense on their own (no passage or recording needed). */
export function standaloneExercises(exercises: ExerciseRow[]): ExerciseRow[] {
    return exercises.filter((e) => !['comprehension', 'dictation', 'placement'].includes(e.type)).slice(0, MAX_EXERCISES);
}

export function dailySteps(counts: { words: number; mistakes: number; exercises: number }): DailyStep[] {
    const steps: DailyStep[] = [];
    if (counts.words > 0) steps.push('words');
    if (counts.mistakes > 0) steps.push('mistakes');
    if (counts.exercises > 0) steps.push('exercises');
    steps.push('speaking');
    return steps;
}

/** Rough minutes: ~20 s per word, ~45 s per mistake or question, 2 min speaking. */
export function estimateMinutes(counts: { words: number; mistakes: number; exercises: number }): number {
    return Math.max(2, Math.ceil((counts.words * 20 + (counts.mistakes + counts.exercises) * 45 + 120) / 60));
}

/** The learner's calendar day in Vietnam time (XP and streaks use the same day). */
export function dayKey(now = new Date()): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** A different everyday topic each day (Free talk excluded). */
export function topicOfDay(now = new Date()): (typeof SPEAKING_TOPICS)[number] {
    const topics = SPEAKING_TOPICS.filter((t) => t !== 'Free talk');
    const days = Math.floor(Date.parse(`${dayKey(now)}T00:00:00Z`) / 86_400_000);
    return topics[days % topics.length];
}

type Saved = { day: string; done: DailyStep[]; finished?: boolean };
const storageKey = (userId: string) => `englishai.daily.v1.${userId}`;

/** Steps finished today on this device (a new day starts empty). */
export function readDone(userId: string, storage: Pick<Storage, 'getItem'> = localStorage, now = new Date()): DailyStep[] {
    const saved = readSaved(userId, storage, now);
    if (!saved || !Array.isArray(saved.done)) return [];
    return saved.done.filter((s): s is DailyStep => ['words', 'mistakes', 'exercises', 'speaking'].includes(s));
}

function readSaved(userId: string, storage: Pick<Storage, 'getItem'>, now: Date): Saved | null {
    try {
        const saved = JSON.parse(storage.getItem(storageKey(userId)) ?? 'null') as Saved | null;
        return saved && saved.day === dayKey(now) ? saved : null;
    } catch {
        return null;
    }
}

/** True once the learner reached the end of today's session on this device. */
export function readFinished(userId: string, storage: Pick<Storage, 'getItem'> = localStorage, now = new Date()): boolean {
    return readSaved(userId, storage, now)?.finished === true;
}

function write(userId: string, saved: Saved, storage: Pick<Storage, 'setItem'>) {
    try {
        storage.setItem(storageKey(userId), JSON.stringify(saved));
    } catch {
        /* private mode or full storage: progress just is not remembered */
    }
}

export function markFinished(userId: string, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage, now = new Date()) {
    write(userId, { day: dayKey(now), done: readDone(userId, storage, now), finished: true }, storage);
}

export function markDone(userId: string, step: DailyStep, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage, now = new Date()): DailyStep[] {
    const done = [...new Set([...readDone(userId, storage, now), step])];
    write(userId, { day: dayKey(now), done, finished: readFinished(userId, storage, now) }, storage);
    return done;
}
