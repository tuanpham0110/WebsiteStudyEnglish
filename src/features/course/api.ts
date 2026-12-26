import type { ExerciseResult } from '@/features/lessons/ExerciseRunner';
import { logAttempts, logProgress } from '@/lib/progress';
import { db, unwrap } from '@/lib/supabase';
import { words, type Unit } from './data';

/** Saves the first answer to each question and marks the unit finished. */
export async function saveUnit(userId: string, unit: Unit, results: ExerciseResult[], score: number) {
    await logAttempts(
        userId,
        results.map((r) => ({ exercise_id: null, lesson_id: null, skill: 'vocabulary', answer: { course: r.exercise.id, ...r.response }, is_correct: r.correct })),
    );
    await logProgress(userId, { activity: 'vocabulary', ref_id: unit.id, completed: true, score, items_count: results.length });
}

/** Puts the unit's words into the learner's notebook for spaced review; returns how many are there now. */
export async function trackUnitWords(userId: string, unit: Unit): Promise<number> {
    const rows = unwrap(await db().from('vocabulary').select('id').in('slug', unit.words.map((w) => words[w].slug))) as { id: string }[];
    if (rows.length === 0) return 0;
    unwrap(
        await db()
            .from('user_vocabulary')
            .upsert(rows.map((r) => ({ user_id: userId, vocabulary_id: r.id })), { onConflict: 'user_id,vocabulary_id', ignoreDuplicates: true }),
    );
    return rows.length;
}
