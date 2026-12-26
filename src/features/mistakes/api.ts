import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Correction } from '@shared/schemas';
import type { Json } from '@shared/database.types';
import type { ExerciseRow } from '@/lib/answers';
import { cardFor, reviewCard, type FsrsScheduler, type SrsColumns, type SrsRating } from '@/lib/fsrs';
import { logAttempts } from '@/lib/progress';
import { db, unwrap } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

const EXERCISE_COLUMNS = 'id, lesson_id, type, level, prompt, data, answer, explanation_vi, explanation_en, sort_order';
const CARD_COLUMNS = `id, status, interval_days, repetitions, lapses, due_at, last_reviewed_at, fsrs_card, created_at, message_id, exercise_id, messages(content, correction), exercises(${EXERCISE_COLUMNS}, lessons(kind, title_vi, title))`;

type CardRow = {
    id: number;
    status: SrsColumns['status'];
    interval_days: number;
    repetitions: number;
    lapses: number;
    due_at: string;
    last_reviewed_at: string | null;
    fsrs_card: unknown;
    created_at: string;
    message_id: string | null;
    exercise_id: string | null;
    messages: { content: string; correction: Correction | null } | null;
    exercises: (ExerciseRow & { lessons: { kind: string; title_vi: string | null; title: string } | null }) | null;
};

/** What the learner reviews; `null` when the source is gone (unpublished lesson). */
export type MistakeContent =
    | { kind: 'chat'; original: string; corrected: string; explanation: string; example: string }
    | { kind: 'exercise'; exercise: ExerciseRow; skill: LessonSkill; lessonTitle: string | null };
type LessonSkill = 'grammar' | 'reading' | 'listening' | 'vocabulary';

export type MistakeCard = Omit<CardRow, 'messages' | 'exercises'> & { content: MistakeContent | null };

const SKILLS = new Set<LessonSkill>(['grammar', 'reading', 'listening', 'vocabulary']);

export function toMistakeCard(row: CardRow): MistakeCard {
    const { messages, exercises, ...card } = row;
    let content: MistakeContent | null = null;
    const c = messages?.correction;
    if (row.message_id && c?.hasErrors && c.corrected?.trim()) {
        content = { kind: 'chat', original: c.original?.trim() || messages!.content, corrected: c.corrected, explanation: c.explanation ?? '', example: c.example ?? '' };
    } else if (row.exercise_id && exercises) {
        const { lessons, ...exercise } = exercises;
        const kind = lessons?.kind as LessonSkill | undefined;
        content = { kind: 'exercise', exercise, skill: kind && SKILLS.has(kind) ? kind : 'grammar', lessonTitle: lessons ? lessons.title_vi || lessons.title : null };
    }
    return { ...card, content };
}

export const MISTAKE_PAGE_SIZE = 50;

/** Due cards, oldest due first. Cards whose source is gone are left out. */
export function useDueMistakes(limit: number, enabled = true) {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['mistakes', user?.id, 'due', limit],
        enabled: Boolean(user) && enabled,
        queryFn: async () => {
            const now = new Date().toISOString();
            const cards: MistakeCard[] = [];
            // Skip past cards without content, or a batch of them would hide the rest.
            for (let from = 0; cards.length < limit && from < 500; from += limit) {
                const rows = unwrap(
                    await db().from('mistake_cards').select(CARD_COLUMNS).lte('due_at', now).order('due_at').order('id').range(from, from + limit - 1),
                ) as unknown as CardRow[];
                cards.push(...rows.map(toMistakeCard).filter((c) => c.content !== null));
                if (rows.length < limit) break;
            }
            return cards.slice(0, limit);
        },
        // A review in progress restarts when this list reloads; a network blip must not do that.
        refetchOnReconnect: false,
    });
}

export function useMistakeStats() {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['mistakes', user?.id, 'stats'],
        enabled: Boolean(user),
        queryFn: async () => {
            const base = () => db().from('mistake_cards').select('id', { count: 'exact', head: true });
            const count = async (filter: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => {
                const { count: n, error } = await filter(base());
                if (error) throw new Error(error.message);
                return n ?? 0;
            };
            const [total, due, mastered] = await Promise.all([
                count((q) => q),
                count((q) => q.lte('due_at', new Date().toISOString())),
                count((q) => q.eq('status', 'mastered')),
            ]);
            return { total, due, mastered };
        },
    });
}

/** Every card, newest first, one page at a time. */
export function useMistakeList() {
    const { user } = useAuth();
    return useInfiniteQuery({
        queryKey: ['mistakes', user?.id, 'list'],
        enabled: Boolean(user),
        initialPageParam: 0,
        queryFn: async ({ pageParam }) =>
            (
                unwrap(
                    await db()
                        .from('mistake_cards')
                        .select(CARD_COLUMNS)
                        .order('created_at', { ascending: false })
                        .order('id', { ascending: false })
                        .range(pageParam, pageParam + MISTAKE_PAGE_SIZE - 1),
                ) as unknown as CardRow[]
            ).map(toMistakeCard),
        getNextPageParam: (last, pages) => (last.length < MISTAKE_PAGE_SIZE ? undefined : pages.length * MISTAKE_PAGE_SIZE),
    });
}

export class MistakeConflictError extends Error {
    constructor() {
        super('Thẻ này vừa được ôn ở nơi khác. Danh sách đã được tải lại.');
    }
}

/** The next schedule for a card (exported for tests). */
export function nextSchedule(scheduler: FsrsScheduler, card: MistakeCard, rating: SrsRating, now = new Date()): SrsColumns {
    return reviewCard(scheduler, cardFor(scheduler, { ...card, ease_factor: 2.5 }, []), rating, now);
}

export function useMistakeMutations() {
    const { user } = useAuth();
    const qc = useQueryClient();
    const refresh = () => qc.invalidateQueries({ queryKey: ['mistakes'] });

    const review = useMutation({
        mutationFn: async ({ card, rating, scheduler, result }: { card: MistakeCard; rating: SrsRating; scheduler: FsrsScheduler; result?: { answer: Json; correct: boolean } }) => {
            // An exercise answer counts as practice. It is saved first: a wrong answer
            // pulls the card forward, and the schedule below then replaces that.
            if (result && card.content?.kind === 'exercise') {
                await logAttempts(user!.id, [
                    { exercise_id: card.content.exercise.id, lesson_id: card.content.exercise.lesson_id, skill: card.content.skill, answer: result.answer, is_correct: result.correct },
                ]);
            }
            const next = nextSchedule(scheduler, card, rating);
            let query = db()
                .from('mistake_cards')
                .update({ ...next, fsrs_card: JSON.parse(JSON.stringify(next.fsrs_card)) as Json })
                .eq('id', card.id);
            // Optimistic concurrency: only if nobody reviewed it since it was loaded.
            query = card.last_reviewed_at ? query.eq('last_reviewed_at', card.last_reviewed_at) : query.is('last_reviewed_at', null);
            const rows = unwrap(await query.select('id'));
            if (!rows?.length) throw new MistakeConflictError();
            return next;
        },
        // Counts only: refetching the due list would restart a review in progress.
        onSuccess: () => qc.invalidateQueries({ queryKey: ['mistakes', user?.id, 'stats'] }),
        onError: (error) => {
            if (error instanceof MistakeConflictError) void refresh();
        },
    });

    const remove = useMutation({
        mutationFn: async (id: number) => {
            unwrap(await db().from('mistake_cards').delete().eq('id', id));
        },
        onSuccess: refresh,
    });

    return { review, remove, refresh };
}
