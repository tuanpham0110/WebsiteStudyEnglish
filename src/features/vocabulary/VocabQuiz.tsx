import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { OptionTile, ScoreSummary, Stage, StudyHeader, Verdict } from '@/components/common/study';
import { SpeakButton } from '@/components/common/SpeakButton';
import { errorMessage } from '@/lib/api';
import { logAttempts, logProgress } from '@/lib/progress';
import { useAuth } from '@/providers/AuthProvider';
import { useVocabMutations, type TrackedWord, type VocabWord } from './api';

type Question = { word: VocabWord; tracked?: TrackedWord; options: string[]; answer: number };

function shuffle<T>(list: T[]): T[] {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

export function buildQuiz(pool: VocabWord[], tracked: TrackedWord[], size = 10): Question[] {
    const unique = [...new Map(pool.map((w) => [w.meaning_vi, w])).values()];
    if (unique.length < 4) return [];
    return shuffle(unique)
        .slice(0, size)
        .map((word) => {
            const distractors = shuffle(unique.filter((w) => w.id !== word.id)).slice(0, 3).map((w) => w.meaning_vi);
            const options = shuffle([word.meaning_vi, ...distractors]);
            return { word, tracked: tracked.find((t) => t.vocabulary_id === word.id), options, answer: options.indexOf(word.meaning_vi) };
        });
}

export function VocabQuiz({ tracked, catalog }: { tracked: TrackedWord[]; catalog: VocabWord[] }) {
    const { user } = useAuth();
    const qc = useQueryClient();
    const { review } = useVocabMutations();
    const [seed, setSeed] = useState(0);
    const questions = useMemo(() => {
        const pool = tracked.length >= 4 ? tracked.map((t) => t.vocabulary) : catalog;
        return buildQuiz(pool, tracked);
        // Rebuild only when a new quiz is requested (seed) or the word pool size changes,
        // not on every refetch triggered by answering.
        // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional snapshot, see above
    }, [seed, tracked.length, catalog.length]);
    const [index, setIndex] = useState(0);
    const [picked, setPicked] = useState<number | null>(null);
    const [score, setScore] = useState(0);

    if (questions.length === 0) return <EmptyState title="Chưa đủ từ để làm quiz" description="Cần ít nhất 4 từ có nghĩa khác nhau." />;

    if (index >= questions.length) {
        return (
            <ScoreSummary
                correct={score}
                total={questions.length}
                unit="câu đúng"
                action={
                    <Button
                        onClick={() => {
                            setSeed((s) => s + 1);
                            setIndex(0);
                            setScore(0);
                            setPicked(null);
                        }}
                    >
                        <RotateCcw className="h-4 w-4" aria-hidden /> Làm quiz mới
                    </Button>
                }
            />
        );
    }

    const q = questions[index];
    const choose = async (i: number) => {
        if (picked !== null) return;
        setPicked(i);
        const correct = i === q.answer;
        if (correct) setScore((s) => s + 1);
        if (!user) return;
        try {
            await logAttempts(user.id, [{ exercise_id: null, lesson_id: null, skill: 'vocabulary', answer: { word: q.word.word, choice: q.options[i] }, is_correct: correct }]);
            if (q.tracked) await review.mutateAsync({ entry: q.tracked, rating: correct ? 2 : 0, mode: 'quiz' });
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const next = async () => {
        setPicked(null);
        if (index + 1 >= questions.length && user) {
            await logProgress(user.id, { activity: 'vocabulary', ref_id: 'quiz', items_count: questions.length, completed: true, score: Math.round((score / questions.length) * 100) }).catch(() => {});
            void qc.invalidateQueries({ queryKey: ['vocab-tracked'] });
            void qc.invalidateQueries({ queryKey: ['dashboard'] });
        }
        setIndex(index + 1);
    };

    return (
        <div className="mx-auto max-w-3xl">
            <StudyHeader label="Chọn nghĩa đúng của từ" count={`${index + 1}/${questions.length}`} value={index} max={questions.length} progressLabel="Tiến độ quiz" />
            <Stage art>
                <p className="flex items-center justify-center gap-3 text-4xl font-extrabold">
                    {q.word.word} <SpeakButton text={q.word.word} size="icon" />
                </p>
                {q.word.ipa && <p className="mt-1 text-lg text-hero-muted">{q.word.ipa}</p>}
            </Stage>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {q.options.map((o, i) => (
                    <OptionTile key={o} index={i} onClick={() => void choose(i)} disabled={picked !== null} state={picked === null ? undefined : i === q.answer ? 'right' : i === picked ? 'wrong' : 'off'}>
                        {o}
                    </OptionTile>
                ))}
            </div>
            {picked !== null && (
                <>
                    <Verdict kind={picked === q.answer ? 'right' : 'wrong'} title={picked === q.answer ? 'Chính xác!' : 'Chưa đúng'}>
                        <p>
                            <strong>{q.word.word}</strong>: {q.word.meaning_vi}
                        </p>
                        {q.word.example_en && <p className="text-fg-2 italic">{q.word.example_en}</p>}
                    </Verdict>
                    <div className="mt-6 flex justify-center">
                        <Button size="lg" className="w-full rounded-2xl sm:w-64" onClick={() => void next()}>
                            {index + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp'}
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
}
