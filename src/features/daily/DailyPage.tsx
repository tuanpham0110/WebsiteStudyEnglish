import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BookA, Check, Mic, NotebookPen, PartyPopper, SpellCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useLearnerContext } from '@/hooks/useUserData';
import { errorMessage } from '@/lib/api';
import type { ExerciseRow } from '@/lib/answers';
import { isDue } from '@/lib/fsrs';
import { logAttempts, logProgress } from '@/lib/progress';
import { cn } from '@/lib/cn';
import { useAuth } from '@/providers/AuthProvider';
import { ExerciseRunner, type ExerciseResult } from '@/features/lessons/ExerciseRunner';
import { saveLessonResults } from '@/features/lessons/LessonList';
import { useCompletedLessons, useLesson, useLessonList, type GrammarContent, type LessonRow } from '@/features/lessons/api';
import { useDueMistakes, type MistakeCard } from '@/features/mistakes/api';
import { MistakeReview } from '@/features/mistakes/MistakeReview';
import { Stage, type Tone } from '@/components/common/study';
import { ReviewDeck } from '@/features/vocabulary/ReviewDeck';
import { useTrackedWords, type TrackedWord } from '@/features/vocabulary/api';
import {
    MAX_MISTAKES,
    MAX_WORDS,
    dailySteps,
    estimateMinutes,
    markDone,
    markFinished,
    pickLesson,
    readDone,
    readFinished,
    standaloneExercises,
    topicOfDay,
    type DailyStep,
} from './plan';

const STEP_INFO: Record<DailyStep, { label: string; icon: typeof BookA; tone: Tone }> = {
    words: { label: 'Ôn từ vựng', icon: BookA, tone: 2 },
    mistakes: { label: 'Sửa lỗi cũ', icon: NotebookPen, tone: 7 },
    exercises: { label: 'Ngữ pháp', icon: SpellCheck, tone: 4 },
    speaking: { label: 'Nói 2 phút', icon: Mic, tone: 3 },
};

type Plan = {
    words: TrackedWord[];
    mistakes: MistakeCard[];
    lesson: LessonRow<GrammarContent> | null;
    exercises: ExerciseRow[];
    /** All of the lesson's exercises are in the session: finishing it completes the lesson. */
    wholeLesson: boolean;
};

/** One run through the plan. `fresh` ignores steps already finished today ("Học thêm"). */
function Session({ plan, userId, fresh }: { plan: Plan; userId: string; fresh: boolean }) {
    const qc = useQueryClient();
    const counts = { words: plan.words.length, mistakes: plan.mistakes.length, exercises: plan.exercises.length };
    const [steps] = useState(() => dailySteps(counts));
    const [done, setDone] = useState<DailyStep[]>(() => (fresh ? [] : readDone(userId).filter((s) => steps.includes(s))));
    const [skipped, setSkipped] = useState<DailyStep[]>([]);
    const [finishedStep, setFinishedStep] = useState<DailyStep | null>(null);
    const [topic] = useState(() => topicOfDay());
    const current = steps.find((s) => !done.includes(s) && !skipped.includes(s)) ?? null;
    // While a step is finished but not yet left, its end screen stays on view.
    const shown = finishedStep ?? current;
    const activity = shown === 'words' ? 'vocabulary' : 'grammar';
    useStudyTimer(activity, { refId: 'daily', enabled: shown !== null && shown !== 'speaking' });

    // The session counts as finished as soon as no step is left, even before "Tiếp tục".
    const settle = (nextDone: DailyStep[], nextSkipped: DailyStep[]) => {
        if (steps.every((s) => nextDone.includes(s) || nextSkipped.includes(s))) markFinished(userId);
    };
    const complete = (step: DailyStep) => {
        markDone(userId, step);
        const nextDone = [...new Set([...done, step])];
        setDone(nextDone);
        setFinishedStep(step);
        settle(nextDone, skipped);
    };
    const skip = (step: DailyStep) => {
        const nextSkipped = [...skipped, step];
        setSkipped(nextSkipped);
        settle(done, nextSkipped);
    };

    const saveExercises = async (results: ExerciseResult[]) => {
        if (results.length === 0 || !plan.lesson) return;
        try {
            if (plan.wholeLesson) {
                await saveLessonResults(userId, 'grammar', plan.lesson.id, results);
                void qc.invalidateQueries({ queryKey: ['completed-lessons'] });
            } else {
                // Part of a lesson: saved as practice, the lesson itself stays unfinished.
                await logAttempts(
                    userId,
                    results.map((r) => ({ exercise_id: r.exercise.id, lesson_id: plan.lesson!.id, skill: 'grammar', answer: r.response, is_correct: r.correct })),
                );
                const score = Math.round((results.filter((r) => r.correct).length / results.length) * 100);
                await logProgress(userId, { activity: 'grammar', ref_id: 'daily', completed: true, score, items_count: results.length });
            }
            void qc.invalidateQueries({ queryKey: ['dashboard'] });
            void qc.invalidateQueries({ queryKey: ['mistakes'] });
        } catch (error) {
            toast.error(`Không lưu được kết quả: ${errorMessage(error)}`);
        } finally {
            complete('exercises');
        }
    };

    const allDone = shown === null;
    const ShownIcon = shown ? STEP_INFO[shown].icon : BookA;
    return (
        <div className="space-y-5">
            <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Các bước hôm nay">
                {steps.map((step) => {
                    const Icon = STEP_INFO[step].icon;
                    const isDone = done.includes(step);
                    const isCurrent = step === shown;
                    return (
                        <li
                            key={step}
                            aria-current={isCurrent ? 'step' : undefined}
                            data-tone={STEP_INFO[step].tone}
                            className={cn(
                                'tone-block flex items-center gap-3 rounded-2xl p-3 text-base font-bold transition-[box-shadow,opacity]',
                                isCurrent ? 'shadow-card-hover ring-4 ring-primary/30' : 'opacity-80',
                            )}
                        >
                            <span className="tone-cover flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-card">
                                {isDone ? <Check className="h-6 w-6" strokeWidth={3} aria-label="Đã xong" /> : <Icon className="h-6 w-6" aria-hidden />}
                            </span>
                            <span className="min-w-0">{STEP_INFO[step].label}</span>
                            {skipped.includes(step) && <span className="text-xs text-muted">(bỏ qua)</span>}
                        </li>
                    );
                })}
            </ol>

            {allDone ? (
                <Card>
                    <CardBody>
                        <EmptyState
                            icon={<PartyPopper className="h-6 w-6" />}
                            title="Xong bài học hôm nay!"
                            description={
                                done.length > 0
                                    ? `Bạn đã hoàn thành ${done.length}/${steps.length} bước. Thời gian học đã được ghi vào chuỗi ngày và tiến độ.`
                                    : 'Bạn đã bỏ qua các bước hôm nay. Quay lại bất cứ lúc nào để học tiếp.'
                            }
                        />
                        <div className="flex flex-wrap justify-center gap-2">
                            <ButtonLink to="/app" variant="outline">
                                Về tổng quan
                            </ButtonLink>
                            <ButtonLink to="/app/mistakes" variant="ghost">
                                Mở sổ lỗi sai
                            </ButtonLink>
                        </div>
                    </CardBody>
                </Card>
            ) : (
                <Card>
                    <CardHeader title={STEP_INFO[shown].label} description={stepDescription(shown, plan, topic)} icon={<ShownIcon className="h-5 w-5" />} />
                    <CardBody>
                        {shown === 'words' && <ReviewDeck words={plan.words} limit={MAX_WORDS} onDone={() => complete('words')} />}
                        {shown === 'mistakes' && <MistakeReview cards={plan.mistakes} onDone={() => complete('mistakes')} />}
                        {shown === 'exercises' && <ExerciseRunner exercises={plan.exercises} onComplete={saveExercises} />}
                        {shown === 'speaking' && (
                            <div className="space-y-5">
                                <Stage art>
                                    <p className="text-sm font-semibold text-hero-muted">Chủ đề hôm nay</p>
                                    <p className="mt-1 text-3xl font-extrabold">{topic}</p>
                                </Stage>
                                <p className="text-base text-fg-2">Hãy nói khoảng 2 phút, dùng lại vài từ vừa ôn. Chế độ văn bản không cần micro; mỗi lượt trả lời của AI tính 1 lượt chat.</p>
                                <div className="flex flex-wrap gap-2">
                                    <ButtonLink to={`/app/speaking?topic=${encodeURIComponent(topic)}`} target="_blank" rel="noopener">
                                        <Mic className="h-4 w-4" aria-hidden /> Mở Luyện nói (tab mới)
                                    </ButtonLink>
                                    <Button variant="outline" onClick={() => complete('speaking')}>
                                        Tôi đã luyện xong
                                    </Button>
                                </div>
                            </div>
                        )}
                        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
                            {finishedStep ? (
                                <Button onClick={() => setFinishedStep(null)}>Tiếp tục</Button>
                            ) : (
                                <Button variant="ghost" onClick={() => skip(shown)}>
                                    Bỏ qua bước này
                                </Button>
                            )}
                        </div>
                    </CardBody>
                </Card>
            )}
        </div>
    );
}

function stepDescription(step: DailyStep, plan: Plan, topic: string) {
    switch (step) {
        case 'words':
            return `${plan.words.length} từ đến hạn ôn theo lịch lặp lại ngắt quãng.`;
        case 'mistakes':
            return `${plan.mistakes.length} lỗi bạn từng mắc trong AI Chat hoặc bài tập.`;
        case 'exercises':
            return `${plan.exercises.length} câu từ bài “${plan.lesson?.title_vi || plan.lesson?.title}” (${plan.lesson?.level}).`;
        case 'speaking':
            return `Tùy chọn · chủ đề ${topic}`;
    }
}

export default function DailyPage() {
    const { user } = useAuth();
    const qc = useQueryClient();
    const learner = useLearnerContext();
    const tracked = useTrackedWords();
    const mistakes = useDueMistakes(MAX_MISTAKES);
    const lessons = useLessonList('grammar');
    const completed = useCompletedLessons('grammar');
    const lesson = useMemo(
        () => (lessons.data && completed.data && !learner.loading ? pickLesson(lessons.data, completed.data, learner.level) : null),
        [lessons.data, completed.data, learner.loading, learner.level],
    );
    const lessonDetail = useLesson<GrammarContent>(lesson?.id);
    // Read once: finishing the session below must not swap its summary for this screen.
    const [finishedToday] = useState(() => (user ? readFinished(user.id) : false));
    const [round, setRound] = useState(finishedToday ? -1 : 0);
    /**
     * The plan is taken once, when everything has loaded. Saving results refetches
     * these queries (and may pick another lesson); the running session keeps its plan.
     */
    const [plan, setPlan] = useState<{ round: number; value: Plan } | null>(null);

    const queries = [tracked, mistakes, lessons, completed];
    const failed = queries.find((q) => q.isError);
    const ready = !failed && Boolean(user) && !queries.some((q) => q.isLoading) && !learner.loading && (lesson === null || !lessonDetail.isLoading);
    if (ready && round >= 0 && plan?.round !== round) {
        const allExercises = lessonDetail.data?.exercises ?? [];
        const exercises = lessonDetail.data?.lesson ? standaloneExercises(allExercises) : [];
        setPlan({
            round,
            value: {
                words: (tracked.data ?? []).filter((w) => isDue(w)).sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at)).slice(0, MAX_WORDS),
                mistakes: mistakes.data ?? [],
                lesson: lessonDetail.data?.lesson ?? null,
                exercises,
                wholeLesson: exercises.length > 0 && exercises.length === allExercises.length,
            },
        });
    }

    let body;
    if (round < 0) {
        body = (
            <Card>
                <CardBody>
                    <EmptyState icon={<PartyPopper className="h-6 w-6" />} title="Bạn đã xong bài học hôm nay" description="Ngày mai sẽ có bài mới. Bạn vẫn có thể học thêm với những gì đang đến hạn." />
                    <div className="flex justify-center">
                        <Button variant="outline" onClick={() => setRound(1)}>
                            Học thêm
                        </Button>
                    </div>
                </CardBody>
            </Card>
        );
    } else if (plan?.round === round && user) {
        const p = plan.value;
        const minutes = estimateMinutes({ words: p.words.length, mistakes: p.mistakes.length, exercises: p.exercises.length });
        body = (
            <>
                <p className="text-sm text-muted">Khoảng {minutes} phút · làm theo thứ tự hoặc bỏ qua bước bất kỳ.</p>
                <Session key={round} plan={p} userId={user.id} fresh={round > 0} />
            </>
        );
    } else if (failed) {
        body = <ErrorState message={errorMessage(failed.error)} onRetry={() => queries.forEach((q) => void q.refetch())} />;
    } else {
        body = <Skeleton className="h-72 w-full" />;
    }

    return (
        <div className="space-y-5">
            <PageHeader
                title="Bài học hôm nay"
                description="Một phiên ngắn ghép từ dữ liệu học của bạn: từ đến hạn ôn, lỗi cũ cần sửa, vài câu ngữ pháp và một chủ đề để nói."
                actions={
                    plan && round >= 0 ? (
                        <Button
                            variant="ghost"
                            onClick={async () => {
                                await Promise.all([qc.invalidateQueries({ queryKey: ['mistakes'] }), qc.invalidateQueries({ queryKey: ['vocab-tracked'] })]);
                                setRound((r) => r + 1);
                            }}
                        >
                            Tạo lại phiên
                        </Button>
                    ) : undefined
                }
            />
            {body}
        </div>
    );
}
