import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, PartyPopper } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { Textarea } from '@/components/ui/form';
import { EmptyState, Progress } from '@/components/ui/feedback';
import { SpeakButton } from '@/components/common/SpeakButton';
import { ExerciseQuestion, type ExerciseResult } from '@/features/lessons/ExerciseRunner';
import { errorMessage } from '@/lib/api';
import { normalizeAnswer } from '@/lib/answers';
import { diffWords } from '@/lib/diff';
import { cardFor, getScheduler, previewLabels, type SrsRating } from '@/lib/fsrs';
import { useSettings } from '@/hooks/useUserData';
import { MistakeConflictError, useMistakeMutations, type MistakeCard } from './api';

const RATINGS: { value: SrsRating; label: string; className: string }[] = [
    { value: 0, label: 'Chưa nhớ', className: 'border-danger/40 text-danger hover:bg-danger-soft' },
    { value: 1, label: 'Khó', className: 'border-warning/40 text-warning hover:bg-warning-soft' },
    { value: 2, label: 'Nhớ', className: 'border-primary/40 text-primary hover:bg-primary-soft' },
    { value: 3, label: 'Dễ', className: 'border-success/40 text-success hover:bg-success-soft' },
];

function Diff({ before, after }: { before: string; after: string }) {
    return (
        <p className="leading-relaxed">
            {diffWords(before, after).map((part, i) =>
                part.type === 'same' ? (
                    <span key={i}>{part.text}</span>
                ) : part.type === 'removed' ? (
                    <del key={i} className="rounded bg-danger-soft text-danger decoration-danger/70">
                        {part.text}
                    </del>
                ) : (
                    <ins key={i} className="rounded bg-success-soft text-success no-underline">
                        {part.text}
                    </ins>
                ),
            )}
        </p>
    );
}

/**
 * Reviews a fixed queue of mistake cards (taken when mounted, so cards that
 * change while reviewing do not reshuffle it). `onDone` runs once at the end.
 */
export function MistakeReview({ cards, onDone, empty }: { cards: MistakeCard[]; onDone?: (reviewed: number) => void; empty?: ReactNode }) {
    const [queue] = useState(cards);
    const [index, setIndex] = useState(0);
    const [reviewed, setReviewed] = useState(0);
    const [attempt, setAttempt] = useState('');
    const [revealed, setRevealed] = useState(false);
    const { review } = useMistakeMutations();
    const retention = useSettings().data?.desired_retention ?? 0.9;
    const scheduler = useQuery({ queryKey: ['fsrs-scheduler', retention], staleTime: Infinity, queryFn: () => getScheduler(retention) });
    const doneRef = useRef(false);

    const finished = index >= queue.length;
    useEffect(() => {
        if (finished && queue.length > 0 && !doneRef.current) {
            doneRef.current = true;
            onDone?.(reviewed);
        }
    }, [finished, queue.length, reviewed, onDone]);

    if (queue.length === 0) {
        return <>{empty ?? <EmptyState icon={<PartyPopper className="h-6 w-6" />} title="Không có lỗi nào đến hạn ôn" description="Lỗi mới sẽ tự được thêm khi AI sửa câu của bạn hoặc khi bạn làm sai bài tập." />}</>;
    }
    if (finished) {
        return <EmptyState icon={<PartyPopper className="h-6 w-6" />} title={`Đã ôn ${reviewed} lỗi`} description="Lịch ôn tiếp theo đã được cập nhật theo câu trả lời của bạn." />;
    }

    const card = queue[index];
    const content = card.content!;
    const advance = (counted: boolean) => {
        if (counted) setReviewed((n) => n + 1);
        setAttempt('');
        setRevealed(false);
        setIndex((i) => i + 1);
    };
    const rate = async (rating: SrsRating, result?: ExerciseResult) => {
        if (!scheduler.data) {
            toast.error('Đang tải lịch ôn, hãy thử lại sau giây lát.');
            return;
        }
        try {
            await review.mutateAsync({
                card,
                rating,
                scheduler: scheduler.data,
                result: result ? { answer: result.response, correct: result.correct } : undefined,
            });
            advance(true);
        } catch (error) {
            toast.error(errorMessage(error));
            // Reviewed elsewhere in the meantime: its new schedule stands, move on.
            if (error instanceof MistakeConflictError) advance(false);
        }
    };
    const preview = scheduler.data ? previewLabels(scheduler.data, cardFor(scheduler.data, { ...card, ease_factor: 2.5 })) : null;

    return (
        <div className="mx-auto max-w-xl">
            <Progress value={index} max={queue.length} label="Tiến độ ôn lỗi" className="mb-4" />
            <Card>
                <CardBody>
                    {content.kind === 'chat' ? (
                        <div className="space-y-4">
                            <div>
                                <p className="text-xs font-medium tracking-wide text-muted uppercase">Câu bạn đã viết trong AI Chat</p>
                                <p className="mt-1 text-lg font-medium">{content.original}</p>
                            </div>
                            {!revealed ? (
                                <>
                                    <label htmlFor={`fix-${card.id}`} className="block text-sm text-fg-2">
                                        Câu này có lỗi. Bạn sẽ sửa thế nào? <span className="text-muted">(không bắt buộc)</span>
                                    </label>
                                    <Textarea id={`fix-${card.id}`} rows={2} value={attempt} onChange={(e) => setAttempt(e.target.value)} placeholder="Viết lại câu đúng…" autoCapitalize="off" spellCheck={false} />
                                    <div className="flex justify-end">
                                        <Button variant="soft" onClick={() => setRevealed(true)}>
                                            <Eye className="h-4 w-4" aria-hidden /> Xem câu đúng
                                        </Button>
                                    </div>
                                </>
                            ) : (
                                <div className="animate-fade-in space-y-3" role="status">
                                    {attempt.trim() && (
                                        <p className={normalizeAnswer(attempt) === normalizeAnswer(content.corrected) ? 'font-medium text-success' : 'text-fg-2'}>
                                            {normalizeAnswer(attempt) === normalizeAnswer(content.corrected) ? 'Bạn sửa giống hệt câu đúng!' : `Bạn viết: ${attempt.trim()}`}
                                        </p>
                                    )}
                                    <div className="rounded-lg bg-surface-2 p-3">
                                        <p className="text-xs text-muted">Câu đúng</p>
                                        <p className="mt-1 flex items-center gap-1 font-semibold">
                                            {content.corrected} <SpeakButton text={content.corrected} />
                                        </p>
                                        <div className="mt-2 text-sm">
                                            <Diff before={content.original} after={content.corrected} />
                                        </div>
                                    </div>
                                    {content.explanation && <p className="text-sm text-fg-2">{content.explanation}</p>}
                                    {content.example && <p className="text-sm text-muted italic">Ví dụ: {content.example}</p>}
                                </div>
                            )}
                        </div>
                    ) : (
                        <ExerciseQuestion
                            key={card.id}
                            exercise={content.exercise}
                            nextLabel={index + 1 >= queue.length ? 'Hoàn tất' : 'Lỗi tiếp theo'}
                            header={<p className="mb-3 text-xs font-medium tracking-wide text-muted uppercase">Bạn từng làm sai câu này{content.lessonTitle ? ` · ${content.lessonTitle}` : ''}</p>}
                            // Answered right → remembered; wrong → again soon.
                            onNext={(result) => rate(result.correct ? 2 : 0, result)}
                        />
                    )}
                </CardBody>
            </Card>
            {content.kind === 'chat' && revealed && (
                <div className="mt-4 grid grid-cols-4 gap-2">
                    {RATINGS.map((r) => (
                        <button
                            key={r.value}
                            type="button"
                            disabled={review.isPending || !preview}
                            onClick={() => void rate(r.value)}
                            className={`rounded-lg border bg-surface px-2 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${r.className}`}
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
