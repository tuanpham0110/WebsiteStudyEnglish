import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Level } from '@shared/constants';
import { db, unwrap } from '@/lib/supabase';
import { fetchAllPages } from '@/lib/paging';
import type { Json } from '@shared/database.types';
import { cardFor, getScheduler, reviewCard, type FsrsScheduler, type ReviewHistoryItem, type SrsColumns, type SrsRating } from '@/lib/fsrs';
import { useSettings } from '@/hooks/useUserData';
import { useAuth } from '@/providers/AuthProvider';

export type VocabWord = {
    id: string;
    owner_id: string | null;
    word: string;
    part_of_speech: string | null;
    ipa: string | null;
    meaning_vi: string;
    definition_en: string | null;
    example_en: string | null;
    example_vi: string | null;
    level: Level | null;
    topic: string | null;
};

export type TrackedWord = {
    vocabulary_id: string;
    status: 'learning' | 'review' | 'mastered';
    is_favorite: boolean;
    ease_factor: number;
    interval_days: number;
    repetitions: number;
    lapses: number;
    due_at: string;
    last_reviewed_at: string | null;
    created_at: string;
    fsrs_card: unknown | null;
    vocabulary: VocabWord;
};

const VOCAB_COLUMNS = 'id, owner_id, word, part_of_speech, ipa, meaning_vi, definition_en, example_en, example_vi, level, topic';
const TRACKED_COLUMNS = `vocabulary_id, status, is_favorite, ease_factor, interval_days, repetitions, lapses, due_at, last_reviewed_at, created_at, fsrs_card, vocabulary(${VOCAB_COLUMNS})`;

export const TOPIC_LABEL: Record<string, string> = {
    basics: 'Từ nền tảng',
    numbers_time: 'Số & thời gian',
    people: 'Gia đình & con người',
    home: 'Nhà cửa',
    actions: 'Hành động',
    describing: 'Miêu tả',
    body: 'Cơ thể',
    clothes: 'Quần áo',
    places: 'Địa điểm',
    nature: 'Thiên nhiên',
    leisure: 'Giải trí',
    daily_life: 'Đời sống',
    food: 'Ẩm thực',
    travel: 'Du lịch',
    work: 'Công việc',
    technology: 'Công nghệ',
    education: 'Học tập',
    health: 'Sức khỏe',
    environment: 'Môi trường',
    emotions: 'Cảm xúc & giao tiếp',
    business: 'Kinh doanh',
    community: 'Cộng đồng',
    communication: 'Giao tiếp',
    culture: 'Văn hóa',
    science: 'Khoa học',
    society: 'Xã hội',
    general: 'Từ thông dụng',
};

function normalizeTracked(rows: unknown[]): TrackedWord[] {
    return (rows as TrackedWord[]).map((r) => ({ ...r, ease_factor: Number(r.ease_factor) }));
}

type CatalogFilters = { level?: string; topic?: string; search?: string };

function catalogQuery(filters: CatalogFilters, withCount = false) {
    // `id` last: a unique tie-breaker keeps range pages from overlapping.
    let query = db()
        .from('vocabulary')
        .select(VOCAB_COLUMNS, withCount ? { count: 'exact' } : undefined)
        .is('owner_id', null)
        .order('level')
        .order('word')
        .order('id');
    if (filters.level) query = query.eq('level', filters.level);
    if (filters.topic) query = query.eq('topic', filters.topic);
    const term = filters.search?.trim().replace(/[,%_().*"'\\]/g, '').slice(0, 80);
    if (term) {
        const pattern = `%${term}%`;
        query = query.or(
            `word.ilike.${pattern},meaning_vi.ilike.${pattern},definition_en.ilike.${pattern},example_en.ilike.${pattern},example_vi.ilike.${pattern}`,
        );
    }
    return query;
}

/** Up to 300 catalog words: a pool for quiz distractors, not a full listing. */
export function useCatalog(filters: CatalogFilters, enabled = true) {
    return useQuery({
        queryKey: ['vocab-catalog', filters],
        enabled,
        staleTime: 30 * 60_000,
        queryFn: async () => unwrap(await catalogQuery(filters).limit(300)) as VocabWord[],
    });
}

/** A few dictionary entries for quick search; words that start with the term come first. */
export function useCatalogSearch(term: string) {
    return useQuery({
        queryKey: ['vocab-catalog', 'quick', term],
        enabled: term !== '',
        staleTime: 5 * 60_000,
        queryFn: async () => {
            const words = unwrap(await catalogQuery({ search: term }).limit(50)) as VocabWord[];
            const t = term.toLowerCase();
            const rank = (w: VocabWord) => (w.word.toLowerCase() === t ? 0 : w.word.toLowerCase().startsWith(t) ? 1 : 2);
            return words.sort((a, b) => rank(a) - rank(b)).slice(0, 6);
        },
    });
}

export const CATALOG_PAGE_SIZE = 100;

/** The dictionary listing, one page at a time, with the total number of matches. */
export function useCatalogPages(filters: CatalogFilters) {
    return useInfiniteQuery({
        queryKey: ['vocab-catalog', 'pages', filters],
        staleTime: 5 * 60_000,
        // Keep the list on screen while a new search loads.
        placeholderData: keepPreviousData,
        initialPageParam: 0,
        queryFn: async ({ pageParam }) => {
            const { data, error, count } = await catalogQuery(filters, pageParam === 0).range(pageParam, pageParam + CATALOG_PAGE_SIZE - 1);
            if (error) throw new Error(error.message);
            return { words: (data ?? []) as VocabWord[], total: count };
        },
        getNextPageParam: (last, pages) => (last.words.length < CATALOG_PAGE_SIZE ? undefined : pages.length * CATALOG_PAGE_SIZE),
    });
}

export function useTrackedWords() {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['vocab-tracked', user?.id],
        enabled: Boolean(user),
        // Saving, removing or reviewing a word refreshes this list; moving between pages does not have to.
        staleTime: 60_000,
        // Every saved word: due counts and the review queue are wrong if any is missing.
        queryFn: async () =>
            normalizeTracked(
                await fetchAllPages((from, to) =>
                    db().from('user_vocabulary').select(TRACKED_COLUMNS).order('created_at', { ascending: false }).order('vocabulary_id').range(from, to),
                ),
            ),
    });
}

/** Saved ratings of one word, used to move pre-FSRS words onto FSRS. */
export async function fetchReviewHistory(userId: string, vocabularyId: string): Promise<ReviewHistoryItem[]> {
    return (unwrap(
        await db()
            .from('vocabulary_reviews')
            .select('rating, reviewed_at')
            .eq('user_id', userId)
            .eq('vocabulary_id', vocabularyId)
            .order('reviewed_at', { ascending: true })
            .limit(500),
    ) ?? []) as ReviewHistoryItem[];
}

type ReviewResult = { ok: boolean; reason?: 'conflict' | 'not_found' } | null;

const SCHEDULE_COLUMNS = 'status, ease_factor, interval_days, repetitions, lapses, due_at, last_reviewed_at, fsrs_card';

/** The stored schedule of one tracked word (after a concurrent review). */
async function fetchSchedule(userId: string, vocabularyId: string) {
    const row = unwrap(
        await db().from('user_vocabulary').select(SCHEDULE_COLUMNS).eq('user_id', userId).eq('vocabulary_id', vocabularyId).maybeSingle(),
    ) as Omit<TrackedWord, 'vocabulary_id' | 'is_favorite' | 'created_at' | 'vocabulary'> | null;
    if (!row) throw new Error('Từ này không còn trong sổ từ của bạn.');
    return { ...row, ease_factor: Number(row.ease_factor) };
}

export function needsHistory(entry: TrackedWord) {
    return !entry.fsrs_card && entry.repetitions > 0;
}

type Schedule = Pick<TrackedWord, 'status' | 'ease_factor' | 'interval_days' | 'repetitions' | 'lapses' | 'due_at' | 'last_reviewed_at' | 'fsrs_card'>;

export type ReviewRpcArgs = {
    p_vocabulary_id: string;
    p_expected_last_reviewed_at: string | null;
    p_fsrs_card: unknown;
    p_status: string;
    p_interval_days: number;
    p_repetitions: number;
    p_lapses: number;
    p_due_at: string;
    p_reviewed_at: string;
    p_rating: SrsRating;
    p_mode: 'flashcard' | 'quiz';
};

/**
 * Schedule one rating and save it atomically (`review_vocabulary`). The RPC only
 * applies if the schedule is unchanged since it was read; after a concurrent review
 * (another tab or device) the rating is applied again on top of the fresh row.
 */
export async function submitReview(input: {
    scheduler: FsrsScheduler;
    entry: TrackedWord;
    /** This tab's latest copy, which may be newer than the caller's snapshot. */
    cached?: TrackedWord;
    rating: SrsRating;
    mode: 'flashcard' | 'quiz';
    /** Ratings saved before FSRS, read for `entry` by the caller. */
    history?: ReviewHistoryItem[];
    rpc: (args: ReviewRpcArgs) => Promise<ReviewResult>;
    fetchSchedule: () => Promise<Schedule>;
    fetchHistory: () => Promise<ReviewHistoryItem[]>;
}): Promise<SrsColumns> {
    const { scheduler, entry, rating, mode, history } = input;
    let current: TrackedWord = input.cached ?? entry;
    for (let attempt = 0; attempt < 2; attempt++) {
        const past =
            history && current.last_reviewed_at === entry.last_reviewed_at ? history : needsHistory(current) ? await input.fetchHistory() : [];
        const next = reviewCard(scheduler, cardFor(scheduler, current, past), rating);
        const result = await input.rpc({
            p_vocabulary_id: entry.vocabulary_id,
            p_expected_last_reviewed_at: current.last_reviewed_at,
            p_fsrs_card: next.fsrs_card,
            p_status: next.status,
            p_interval_days: next.interval_days,
            p_repetitions: next.repetitions,
            p_lapses: next.lapses,
            p_due_at: next.due_at,
            p_reviewed_at: next.last_reviewed_at,
            p_rating: rating,
            p_mode: mode,
        });
        if (result?.ok) return next;
        if (result?.reason !== 'conflict') throw new Error('Từ này không còn trong sổ từ của bạn.');
        current = { ...current, ...(await input.fetchSchedule()) };
    }
    throw new Error('Từ này vừa được ôn ở nơi khác. Hãy thử lại.');
}

export function useVocabMutations() {
    const { user } = useAuth();
    const settings = useSettings();
    const qc = useQueryClient();
    const invalidate = () => {
        void qc.invalidateQueries({ queryKey: ['vocab-tracked'] });
        void qc.invalidateQueries({ queryKey: ['dashboard'] });
    };

    const track = useMutation({
        mutationFn: async (vocabularyId: string) => {
            unwrap(
                await db()
                    .from('user_vocabulary')
                    .upsert({ user_id: user!.id, vocabulary_id: vocabularyId }, { onConflict: 'user_id,vocabulary_id', ignoreDuplicates: true }),
            );
        },
        onSuccess: invalidate,
    });

    const untrack = useMutation({
        mutationFn: async (vocabularyId: string) => {
            unwrap(await db().from('user_vocabulary').delete().eq('user_id', user!.id).eq('vocabulary_id', vocabularyId));
        },
        onSuccess: invalidate,
    });

    const toggleFavorite = useMutation({
        mutationFn: async ({ vocabularyId, value }: { vocabularyId: string; value: boolean }) => {
            unwrap(await db().from('user_vocabulary').update({ is_favorite: value }).eq('user_id', user!.id).eq('vocabulary_id', vocabularyId));
        },
        onSuccess: invalidate,
    });

    const createWord = useMutation({
        mutationFn: async (input: Omit<VocabWord, 'id' | 'owner_id'>) => {
            const row = unwrap(
                await db()
                    .from('vocabulary')
                    .insert({ ...input, owner_id: user!.id })
                    .select('id')
                    .single(),
            ) as { id: string };
            unwrap(await db().from('user_vocabulary').insert({ user_id: user!.id, vocabulary_id: row.id }));
            return row.id;
        },
        onSuccess: invalidate,
    });

    const updateWord = useMutation({
        mutationFn: async ({ id, ...patch }: Partial<VocabWord> & { id: string }) => {
            const { owner_id: _ignored, ...rest } = patch;
            void _ignored;
            unwrap(await db().from('vocabulary').update(rest).eq('id', id).eq('owner_id', user!.id));
        },
        onSuccess: invalidate,
    });

    const deleteWord = useMutation({
        mutationFn: async (id: string) => {
            unwrap(await db().from('vocabulary').delete().eq('id', id).eq('owner_id', user!.id));
        },
        onSuccess: invalidate,
    });

    /** Save a word found in a text: reuse the catalog entry if it exists, else create a personal word. */
    const saveFromText = useMutation({
        mutationFn: async (input: { word: string; meaningVi: string; example?: string; ipa?: string; partOfSpeech?: string; definitionEn?: string }) => {
            const word = input.word.trim().slice(0, 80);
            const existing = unwrap(
                await db().from('vocabulary').select('id').ilike('word', word.replace(/[%_]/g, '')).limit(1),
            ) as { id: string }[];
            const id =
                existing[0]?.id ??
                (
                    unwrap(
                        await db()
                            .from('vocabulary')
                            .insert({
                                owner_id: user!.id,
                                word,
                                meaning_vi: input.meaningVi.slice(0, 300) || '—',
                                example_en: input.example?.slice(0, 500) || null,
                                ipa: input.ipa?.slice(0, 80) || null,
                                part_of_speech: input.partOfSpeech?.slice(0, 30) || null,
                                definition_en: input.definitionEn?.slice(0, 500) || null,
                            })
                            .select('id')
                            .single(),
                    ) as { id: string }
                ).id;
            unwrap(
                await db()
                    .from('user_vocabulary')
                    .upsert({ user_id: user!.id, vocabulary_id: id }, { onConflict: 'user_id,vocabulary_id', ignoreDuplicates: true }),
            );
            return id;
        },
        onSuccess: invalidate,
    });

    const review = useMutation({
        mutationFn: async ({ entry, rating, mode, history }: { entry: TrackedWord; rating: SrsRating; mode: 'flashcard' | 'quiz'; history?: ReviewHistoryItem[] }) => {
            const scheduler = await getScheduler(settings.data?.desired_retention ?? 0.9);
            const key = ['vocab-tracked', user!.id];
            const userId = user!.id;
            const next = await submitReview({
                scheduler,
                entry,
                cached: qc.getQueryData<TrackedWord[]>(key)?.find((w) => w.vocabulary_id === entry.vocabulary_id),
                rating,
                mode,
                history,
                // The card holds Dates; send exactly what JSON serialization makes of them.
                rpc: async (args) =>
                    unwrap(await db().rpc('review_vocabulary', { ...args, p_fsrs_card: JSON.parse(JSON.stringify(args.p_fsrs_card)) as Json })) as ReviewResult,
                fetchSchedule: () => fetchSchedule(userId, entry.vocabulary_id),
                fetchHistory: () => fetchReviewHistory(userId, entry.vocabulary_id),
            });
            // Same shape a refetch would return (the card's dates as JSON strings).
            const saved = { ...next, fsrs_card: JSON.parse(JSON.stringify(next.fsrs_card)) as unknown };
            qc.setQueryData<TrackedWord[]>(key, (list) => list?.map((w) => (w.vocabulary_id === entry.vocabulary_id ? { ...w, ...saved } : w)));
            return next;
        },
    });

    return { track, untrack, toggleFavorite, createWord, updateWord, deleteWord, saveFromText, review, invalidate };
}
