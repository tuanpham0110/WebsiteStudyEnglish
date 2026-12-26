import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PartyPopper, RotateCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState, Progress } from '@/components/ui/feedback';
import { SpeakButton } from '@/components/common/SpeakButton';
import { errorMessage } from '@/lib/api';
import { logProgress } from '@/lib/progress';
import { cardFor, getScheduler, isDue, previewLabels, type SrsRating } from '@/lib/fsrs';
import { useSettings } from '@/hooks/useUserData';
import { useAuth } from '@/providers/AuthProvider';
import { fetchReviewHistory, needsHistory, useVocabMutations, type TrackedWord } from './api';

const RATINGS: { value: SrsRating; label: string; className: string }[] = [
    { value: 0, label: 'Quên', className: 'border-danger/40 text-danger hover:bg-danger-soft' },
    { value: 1, label: 'Khó', className: 'border-warning/40 text-warning hover:bg-warning-soft' },
    { value: 2, label: 'Nhớ', className: 'border-primary/40 text-primary hover:bg-primary-soft' },
    { value: 3, label: 'Dễ', className: 'border-success/40 text-success hover:bg-success-soft' },
];

/** Reviews the due words among `words` (at most `limit`); `onDone` runs after the last one. */
export function ReviewDeck({ words, limit = 30, onDone }: { words: TrackedWord[]; limit?: number; onDone?: (reviewed: number) => void }) {
    const { user } = useAuth();
    const qc = useQueryClient();
    const { review } = useVocabMutations();
    const due = useMemo(() => words.filter((w) => isDue(w)).sort((a,b) => Date.parse(a.due_at)-Date.parse(b.due_at)).slice(0, limit), [words, limit]);
    const [queue] = useState(due);
    const [index, setIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const [reviewed, setReviewed] = useState(0);
    const retention = useSettings().data?.desired_retention ?? 0.9;
    const scheduler = useQuery({ queryKey: ['fsrs-scheduler', retention], staleTime: Infinity, queryFn: () => getScheduler(retention) });
    const current = queue[index] as TrackedWord | undefined;
    // Words scheduled before FSRS: replay their saved ratings once.
    const history = useQuery({
        queryKey: ['vocab-history', current?.vocabulary_id],
        enabled: Boolean(user && current && needsHistory(current)),
        staleTime: Infinity,
        queryFn: () => fetchReviewHistory(user!.id, current!.vocabulary_id),
    });

    if (queue.length === 0) {
        return (
            <EmptyState
                icon={<PartyPopper className="h-6 w-6" />}
                title="Không có từ nào đến hạn ôn"
                description={words.length === 0 ? 'Hãy thêm từ vào sổ từ ở tab Khám phá.' : 'Bạn đã ôn hết. Quay lại sau để ôn tiếp nhé!'}
            />
        );
    }

    if (index >= queue.length) {
        return <EmptyState icon={<PartyPopper className="h-6 w-6" />} title={`Đã ôn ${reviewed} từ`} description="Lịch ôn tiếp theo đã được cập nhật theo câu trả lời của bạn." />;
    }

    const card = queue[index];
    const historyReady = !needsHistory(card) || history.isSuccess || history.isError;
    const pastReviews = needsHistory(card) && history.isSuccess ? history.data : [];
    const preview = scheduler.data && historyReady ? previewLabels(scheduler.data, cardFor(scheduler.data, card, pastReviews)) : null;
    const rate = async (rating: SrsRating) => {
        try {
            await review.mutateAsync({ entry: card, rating, mode: 'flashcard', history: pastReviews });
            const count = reviewed + 1;
            setReviewed(count);
            setFlipped(false);
            setIndex(index + 1);
            if (index + 1 >= queue.length && user) {
                onDone?.(count); // the reviews are saved; logging the session below is secondary
                await logProgress(user.id, { activity: 'vocabulary', ref_id: 'review', items_count: count, completed: true });
                void qc.invalidateQueries({ queryKey: ['vocab-tracked'] });
                void qc.invalidateQueries({ queryKey: ['dashboard'] });
            }
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const v = card.vocabulary;
    return (
        <div className="mx-auto max-w-xl">
            <Progress value={index} max={queue.length} label="Tiến độ ôn tập" className="mb-4" />
            <Card className="hero-panel hero-even relative min-h-72 overflow-hidden rounded-3xl border-0 shadow-card-hover">
                <span aria-hidden className="absolute -top-10 -left-10 h-32 w-32 rounded-full bg-white/10" />
                <span aria-hidden className="absolute -right-8 -bottom-12 h-40 w-40 rounded-full bg-white/10" />
                <CardBody className="hero-ink relative flex min-h-72 flex-col items-center justify-center text-center">
                    <p className="text-4xl font-bold">{v.word}</p>
                    <p className="mt-1 flex items-center gap-1 text-muted">
                        {v.part_of_speech} {v.ipa} <SpeakButton text={v.word} />
                    </p>
                    {flipped ? (
                        <div className="mt-5 animate-fade-in space-y-1.5">
                            <p className="text-lg font-medium text-fg">{v.meaning_vi}</p>
                            {v.definition_en && <p className="text-sm text-fg-2">{v.definition_en}</p>}
                            {v.example_en && (
                                <p className="flex items-center justify-center gap-1 text-sm text-muted italic">
                                    {v.example_en} <SpeakButton text={v.example_en} />
                                </p>
                            )}
                        </div>
                    ) : (
                        <Button className="mt-6" onClick={() => setFlipped(true)}>
                            <RotateCw className="h-4 w-4" aria-hidden /> Xem nghĩa
                        </Button>
                    )}
                </CardBody>
            </Card>
            {flipped && (
                <div className="mt-4 grid grid-cols-4 gap-2">
                    {RATINGS.map((r) => (
                        <button
                            key={r.value}
                            type="button"
                            disabled={review.isPending || !preview}
                            onClick={() => void rate(r.value)}
                            className={`rounded-xl border-2 bg-surface px-2 py-2.5 hover:-translate-y-0.5 text-sm font-medium transition-colors disabled:opacity-50 ${r.className}`}
                        >
                            {r.label}
                            <span className="block text-xs font-normal opacity-80">{preview ? preview[r.value] : '…'}</span>
                        </button>
                    ))}
                </div>
            )}
            <p className="tabular mt-3 text-center text-xs text-muted">
                {index + 1}/{queue.length}
            </p>
        </div>
    );
}
