import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PartyPopper, RotateCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { RatingButtons, Stage, StudyHeader } from '@/components/common/study';
import { SpeakButton } from '@/components/common/SpeakButton';
import { errorMessage } from '@/lib/api';
import { logProgress } from '@/lib/progress';
import { cardFor, getScheduler, isDue, previewLabels, type SrsRating } from '@/lib/fsrs';
import { useSettings } from '@/hooks/useUserData';
import { useAuth } from '@/providers/AuthProvider';
import { fetchReviewHistory, needsHistory, useVocabMutations, type TrackedWord } from './api';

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
        <div className="mx-auto max-w-2xl">
            <StudyHeader label="Ôn thẻ từ" count={`${index + 1}/${queue.length}`} value={index} max={queue.length} progressLabel="Tiến độ ôn tập" />
            <Stage key={`${index}-${flipped}`} art={!flipped} className="card-turn flex min-h-80 flex-col items-center justify-center">
                <p className="text-4xl font-extrabold sm:text-5xl">{v.word}</p>
                <p className="mt-2 flex items-center gap-2 text-lg text-hero-muted">
                    {v.part_of_speech} {v.ipa} <SpeakButton text={v.word} size="icon" />
                </p>
                {flipped ? (
                    <div className="mt-5 w-full space-y-2 border-t border-white/25 pt-5">
                        <p className="text-2xl font-extrabold text-primary">{v.meaning_vi}</p>
                        {v.definition_en && <p className="text-base">{v.definition_en}</p>}
                        {v.example_en && (
                            <p className="flex items-center justify-center gap-2 text-base italic">
                                {v.example_en} <SpeakButton text={v.example_en} />
                            </p>
                        )}
                    </div>
                ) : (
                    <Button size="lg" className="mt-6 rounded-2xl" onClick={() => setFlipped(true)}>
                        <RotateCw className="h-5 w-5" aria-hidden /> Xem nghĩa
                    </Button>
                )}
            </Stage>
            {flipped && <RatingButtons preview={preview} disabled={review.isPending} onRate={(r) => void rate(r)} />}
        </div>
    );
}
