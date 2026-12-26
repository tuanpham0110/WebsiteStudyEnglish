import { useQuery } from '@tanstack/react-query';
import type { Level } from '@shared/constants';
import type { ExerciseRow } from '@/lib/answers';
import { db, unwrap } from '@/lib/supabase';
import { fetchAllPages } from '@/lib/paging';
import { useAuth } from '@/providers/AuthProvider';

export type LessonKind = 'grammar' | 'reading' | 'listening' | 'pronunciation';

export type LessonRow<C = Record<string, unknown>> = {
    id: string;
    kind: LessonKind;
    level: Level;
    topic: string;
    title: string;
    title_vi: string | null;
    summary: string | null;
    content: C;
    sort_order: number;
};

export type GrammarContent = {
    explanationVi: string;
    explanationEn: string;
    structure: string[];
    examples: { en: string; vi?: string; correct: boolean; fix?: string; note?: string }[];
    tips: string[];
};
export type ReadingContent = { passage: string; summaryVi: string; wordCount: number };
export type ListeningContent = { script: { speaker: string; text: string; audioUrl?: string }[]; summaryVi: string; dictation: string[] };
export type PronunciationContent = { tipsVi: string; sentences: { text: string }[] };

const LIST_COLUMNS = 'id, kind, level, topic, title, title_vi, summary, sort_order';
const LESSON_COLUMNS = `${LIST_COLUMNS}, content` as const;

export type LessonSummary = Omit<LessonRow, 'content'>;

/** Titles and summaries only: a list never needs the lesson texts, which are most of the data. */
export function useLessonList(kind: LessonKind) {
    return useQuery({
        queryKey: ['lessons', kind, 'list'],
        staleTime: 30 * 60_000,
        queryFn: async () =>
            unwrap(await db().from('lessons').select(LIST_COLUMNS).eq('is_published', true).eq('kind', kind).order('level').order('sort_order')) as LessonSummary[],
    });
}

/** Every lesson of a kind with its content. */
export function useLessons<C>(kind: LessonKind) {
    return useQuery({
        queryKey: ['lessons', kind],
        staleTime: 10 * 60_000,
        queryFn: async () =>
            unwrap(await db().from('lessons').select(LESSON_COLUMNS).eq('is_published',true).eq('kind', kind).order('level').order('sort_order')) as LessonRow<C>[],
    });
}

export function useLesson<C>(id: string | undefined) {
    return useQuery({
        queryKey: ['lesson', id],
        enabled: Boolean(id),
        staleTime: 10 * 60_000,
        queryFn: async () => {
            const lesson = unwrap(await db().from('lessons').select(LESSON_COLUMNS).eq('is_published',true).eq('id', id!).maybeSingle()) as LessonRow<C> | null;
            const exercises = unwrap(
                await db()
                    .from('exercises')
                    .select('id, lesson_id, type, level, prompt, data, answer, explanation_vi, explanation_en, sort_order')
                    .eq('lesson_id', id!)
                    .order('sort_order'),
            ) as ExerciseRow[];
            return lesson ? { lesson, exercises } : null;
        },
    });
}

/** Map of lesson id → best score (or null) for lessons the user completed. */
export function useCompletedLessons(activity: LessonKind) {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['completed-lessons', user?.id, activity],
        enabled: Boolean(user),
        queryFn: async () => {
            // One row per completion, so a long-time learner can have thousands.
            const rows = await fetchAllPages<{ ref_id: string; score: number | null }>((from, to) =>
                db().from('learning_progress').select('ref_id, score').eq('activity', activity).eq('completed', true).not('ref_id', 'is', null).order('id').range(from, to),
            );
            const map = new Map<string, number | null>();
            for (const r of rows) {
                const prev = map.get(r.ref_id);
                const score = r.score === null ? null : Number(r.score);
                map.set(r.ref_id, prev === undefined || prev === null ? score : Math.max(prev, score ?? 0));
            }
            return map;
        },
    });
}
