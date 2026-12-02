// FSRS scheduling via ts-fsrs (default FSRS-7 parameters). Ratings in the UI and in
// vocabulary_reviews stay 0 again · 1 hard · 2 good · 3 easy.
import { DefaultScheduler, Rating } from 'ts-fsrs';
import { z } from 'zod';

export type SrsRating = 0 | 1 | 2 | 3;

const createScheduler = (desiredRetention: number) =>
    DefaultScheduler({ version: 'FSRS-7', desiredRetention, enableFuzz: false, maximumInterval: 3650 });

export type FsrsScheduler = Awaited<ReturnType<typeof createScheduler>>;
export type FsrsCard = Parameters<FsrsScheduler['review']>[0]['card'];

export type StoredSrs = {
    fsrs_card: unknown | null;
    ease_factor: number;
    interval_days: number;
    repetitions: number;
    lapses: number;
    due_at: string;
    last_reviewed_at: string | null;
    created_at: string;
};

export type ReviewHistoryItem = { rating: number; reviewed_at: string };

export type SrsColumns = {
    fsrs_card: FsrsCard;
    due_at: string;
    interval_days: number;
    repetitions: number;
    lapses: number;
    last_reviewed_at: string;
    status: 'learning' | 'review' | 'mastered';
};

const GRADES = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy] as const;
const MASTERED_DAYS = 21;
const DAY = 86_400_000;

const schedulers = new Map<number, Promise<FsrsScheduler>>();

/** One scheduler per retention target (0.70–0.97). */
export function getScheduler(desiredRetention = 0.9): Promise<FsrsScheduler> {
    const key = Math.round(Math.min(0.97, Math.max(0.7, Number.isFinite(desiredRetention) ? desiredRetention : 0.9)) * 100);
    let scheduler = schedulers.get(key);
    if (!scheduler) {
        scheduler = createScheduler(key / 100).catch((error) => {
            schedulers.delete(key);
            throw error;
        });
        schedulers.set(key, scheduler);
    }
    return scheduler;
}

/** "Mastered" is a progress label; those words still return when due. */
export function isDue(state: { due_at: string }, now = Date.now()): boolean {
    return Date.parse(state.due_at) <= now;
}

const storedDate = z.union([z.string().datetime({ offset: true }), z.date()]).transform((v) => new Date(v));
const storedCardSchema = z.object({
    cardId: z.string().min(1), stability: z.number().nonnegative(), stabilityFast: z.number().nonnegative(),
    difficulty: z.number().min(0).max(10), state: z.number().int().min(0).max(3),
    scheduleStatus: z.enum(['new', 'learning', 'review', 'relearning']),
    dueAt: storedDate, lastReviewAt: storedDate.nullable(),
    reps: z.number().int().nonnegative(), lapses: z.number().int().nonnegative(),
    scheduledDays: z.number().nonnegative(), learningStep: z.number().int().nonnegative(),
});

/**
 * The card to review. Words scheduled before FSRS have no stored card: their saved
 * review history is replayed through FSRS (the existing due date is kept). Without
 * history, the old SM-2 interval and ease are used as a rough starting estimate.
 */
export function cardFor(scheduler: FsrsScheduler, row: StoredSrs, history: ReviewHistoryItem[] = []): FsrsCard {
    const saved = storedCardSchema.safeParse(row.fsrs_card);
    if (saved.success) return saved.data as FsrsCard;
    const createdAt = new Date(row.created_at);
    if (history.length > 0) {
        const sorted = [...history].sort((a, b) => a.reviewed_at.localeCompare(b.reviewed_at));
        let card = scheduler.newCard({ now: new Date(Math.min(createdAt.getTime(), Date.parse(sorted[0].reviewed_at))) }) as FsrsCard;
        for (const h of sorted) {
            card = scheduler.review({ card, grade: GRADES[Math.min(3, Math.max(0, h.rating))], now: new Date(h.reviewed_at) }).card as FsrsCard;
        }
        return { ...card, dueAt: new Date(row.due_at) };
    }
    const fresh = scheduler.newCard({ now: createdAt }) as FsrsCard;
    if (row.repetitions === 0) return fresh;
    const stability = Math.max(0.5, row.interval_days);
    const ease = Math.min(3, Math.max(1.3, Number(row.ease_factor) || 2.5));
    return {
        ...fresh,
        stability,
        stabilityFast: stability,
        difficulty: Math.min(10, Math.max(1, 11 - ((ease - 1.3) / 1.7) * 9)),
        state: 2,
        scheduleStatus: 'review',
        reps: row.repetitions,
        lapses: row.lapses,
        scheduledDays: row.interval_days,
        lastReviewAt: row.last_reviewed_at ? new Date(row.last_reviewed_at) : createdAt,
        dueAt: new Date(row.due_at),
    } as FsrsCard;
}

export function reviewCard(scheduler: FsrsScheduler, card: FsrsCard, rating: SrsRating, now = new Date()): SrsColumns {
    const next = scheduler.review({ card, grade: GRADES[rating], now }).card;
    const days = Number(next.scheduledDays) || 0;
    const learning = next.state === 1 || next.state === 3;
    return {
        fsrs_card: next,
        due_at: next.dueAt.toISOString(),
        interval_days: Math.min(3650, Math.max(0, Math.round(days))),
        repetitions: Math.min(10_000, next.reps),
        lapses: Math.min(10_000, next.lapses),
        last_reviewed_at: now.toISOString(),
        status: days >= MASTERED_DAYS ? 'mastered' : learning ? 'learning' : 'review',
    };
}

export function formatInterval(ms: number): string {
    const minutes = Math.max(1, Math.round(ms / 60_000));
    if (minutes < 60) return `${minutes} phút`;
    if (ms < DAY) return `${Math.round(ms / 3_600_000)} giờ`;
    const days = Math.round(ms / DAY);
    if (days < 30) return `${days} ngày`;
    if (days < 365) return `${Math.round(days / 30)} tháng`;
    return `${Math.round((days / 365) * 10) / 10} năm`;
}

/** Next interval for each rating, for the buttons under a card. */
export function previewLabels(scheduler: FsrsScheduler, card: FsrsCard, now = new Date()): Record<SrsRating, string> {
    const out = {} as Record<SrsRating, string>;
    ([0, 1, 2, 3] as const).forEach((rating) => {
        const next = scheduler.review({ card, grade: GRADES[rating], now }).card;
        out[rating] = formatInterval(next.dueAt.getTime() - now.getTime());
    });
    return out;
}
