import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, PartyPopper } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { Textarea } from '@/components/ui/form';
import { EmptyState } from '@/components/ui/feedback';
import { Contrast, RatingButtons, Stage, StudyHeader } from '@/components/common/study';
import { ExerciseQuestion, type ExerciseResult } from '@/features/lessons/ExerciseRunner';
import { errorMessage } from '@/lib/api';
import { normalizeAnswer } from '@/lib/answers';
import { diffWords } from '@/lib/diff';
import { cardFor, getScheduler, previewLabels, type SrsRating } from '@/lib/fsrs';
import { useSettings } from '@/hooks/useUserData';
import { MistakeConflictError, useMistakeMutations, type MistakeCard } from './api';

function Diff({ before, after }: { before: string; after: string }) {
    return (
        <span className="block text-base leading-relaxed">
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
        </span>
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
        <div className="mx-auto max-w-3xl">
            <StudyHeader label="Sửa lỗi cũ" count={`${index + 1}/${queue.length}`} value={index} max={queue.length} progressLabel="Tiến độ ôn lỗi" />
            <Card>
                <CardBody>
                    {content.kind === 'chat' ? (
                        <div className="space-y-5">
                            <Stage>
                                <p className="text-sm font-semibold text-hero-muted">Câu bạn đã viết trong AI Chat</p>
                                <p className="mt-2 text-2xl leading-snug font-extrabold">{content.original}</p>
                            </Stage>
                            {!revealed ? (
                                <>
                                    <label htmlFor={`fix-${card.id}`} className="block text-base font-semibold">
                                        Câu này có lỗi. Bạn sẽ sửa thế nào? <span className="font-normal text-muted">(không bắt buộc)</span>
                                    </label>
                                    <Textarea className="rounded-2xl border-2 px-4 py-3 text-lg" id={`fix-${card.id}`} rows={2} value={attempt} onChange={(e) => setAttempt(e.target.value)} placeholder="Viết lại câu đúng…" autoCapitalize="off" spellCheck={false} />
                                    <div className="flex justify-center">
                                        <Button size="lg" className="rounded-2xl" onClick={() => setRevealed(true)}>
                                            <Eye className="h-4 w-4" aria-hidden /> Xem câu đúng
                                        </Button>
                                    </div>
                                </>
                            ) : (
                                <div className="animate-fade-in space-y-3" role="status">
                                    {attempt.trim() && (
                                        <p className={normalizeAnswer(attempt) === normalizeAnswer(content.corrected) ? 'text-lg font-bold text-success' : 'text-base text-fg-2'}>
                                            {normalizeAnswer(attempt) === normalizeAnswer(content.corrected) ? 'Bạn sửa giống hệt câu đúng!' : `Bạn viết: ${attempt.trim()}`}
                                        </p>
                                    )}
                                    <Contrast
                                        wrong={content.original}
                                        right={content.corrected}
                                        note={
                                            <>
                                                <Diff before={content.original} after={content.corrected} />
                                                {content.explanation && <span className="mt-1 block">{content.explanation}</span>}
                                                {content.example && <span className="mt-1 block text-muted italic">Ví dụ: {content.example}</span>}
                                            </>
                                        }
                                    />
                                </div>
                            )}
                        </div>
                    ) : (
                        <ExerciseQuestion
                            key={card.id}
                            exercise={content.exercise}
                            nextLabel={index + 1 >= queue.length ? 'Hoàn tất' : 'Lỗi tiếp theo'}
                            header={<p className="mb-3 text-center text-base font-semibold text-fg-2">Bạn từng làm sai câu này{content.lessonTitle ? ` · ${content.lessonTitle}` : ''}</p>}
                            // Answered right → remembered; wrong → again soon.
                            onNext={(result) => rate(result.correct ? 2 : 0, result)}
                        />
                    )}
                </CardBody>
            </Card>
            {content.kind === 'chat' && revealed && <RatingButtons preview={preview} disabled={review.isPending} onRate={(r) => void rate(r)} forgotLabel="Chưa nhớ" />}
        </div>
    );
}
