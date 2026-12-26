import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Lightbulb, RotateCcw, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { SpeakButton } from '@/components/common/SpeakButton';
import { Button } from '@/components/ui/button';
import { EmptyState, Progress } from '@/components/ui/feedback';
import { Input } from '@/components/ui/form';
import { errorMessage } from '@/lib/api';
import { cn } from '@/lib/cn';
import { isDue } from '@/lib/fsrs';
import { logAttempts, logProgress } from '@/lib/progress';
import { useAuth } from '@/providers/AuthProvider';
import { fetchReviewHistory, needsHistory, useVocabMutations, type TrackedWord, type VocabWord } from './api';
import { blankOut, checkTyping, hintFor, typingRating, type TypingResult } from './typing';

const SIZE = 10;
type Question = { word: VocabWord; tracked?: TrackedWord };

function pick(tracked: TrackedWord[], catalog: VocabWord[]): Question[] {
    const shuffled = <T,>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    if (tracked.length === 0) return shuffled(catalog).slice(0, SIZE).map((word) => ({ word }));
    // Due words first, then the rest of the notebook.
    const due = shuffled(tracked.filter((t) => isDue(t)));
    const later = shuffled(tracked.filter((t) => !isDue(t)));
    return [...due, ...later].slice(0, SIZE).map((t) => ({ word: t.vocabulary, tracked: t }));
}

/** See the meaning, type the word. Only due words move the review schedule. */
export function TypingPractice({ tracked, catalog }: { tracked: TrackedWord[]; catalog: VocabWord[] }) {
    const { user } = useAuth();
    const qc = useQueryClient();
    const { review } = useVocabMutations();
    // A round is fixed when it starts: refetches after each answer must not change it.
    const [questions, setQuestions] = useState(() => pick(tracked, catalog));
    const [index, setIndex] = useState(0);
    const [text, setText] = useState('');
    const [hinted, setHinted] = useState(false);
    const [result, setResult] = useState<TypingResult | null>(null);
    const [missed, setMissed] = useState<VocabWord[]>([]);
    const input = useRef<HTMLInputElement>(null);
    const nextButton = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (result) nextButton.current?.focus();
        else if (index > 0) input.current?.focus();
    }, [result, index]);

    if (questions.length === 0) return <EmptyState title="Chưa có từ để luyện" description="Lưu vài từ vào sổ từ rồi quay lại nhé." />;

    if (index >= questions.length) {
        return (
            <div className="text-center">
                <p className="tabular text-4xl font-semibold">{questions.length - missed.length}/{questions.length}</p>
                <p className="mt-1 text-sm text-muted">từ gõ đúng</p>
                {missed.length > 0 && (
                    <ul className="mx-auto mt-5 max-w-md divide-y divide-border rounded-lg border border-border text-left text-sm">
                        {missed.map((w) => (
                            <li key={w.id} className="flex items-center gap-2 px-4 py-2">
                                <span className="font-semibold">{w.word}</span>
                                <span className="min-w-0 flex-1 text-muted">{w.meaning_vi}</span>
                                <SpeakButton text={w.word} />
                            </li>
                        ))}
                    </ul>
                )}
                <Button
                    variant="outline"
                    className="mt-6"
                    onClick={() => {
                        setQuestions(pick(tracked, catalog));
                        setMissed([]);
                        setIndex(0);
                    }}
                >
                    <RotateCcw className="h-4 w-4" aria-hidden /> Luyện lượt mới
                </Button>
            </div>
        );
    }

    const { word, tracked: entry } = questions[index];
    const example = blankOut(word.example_en, word.word);
    const definition = word.definition_en && (blankOut(word.definition_en, word.word) ?? word.definition_en);

    const check = async (giveUp = false) => {
        if (result) return;
        const outcome = giveUp ? 'wrong' : checkTyping(text, word.word);
        setResult(outcome);
        if (outcome !== 'correct') setMissed((m) => [...m, word]);
        if (!user) return;
        try {
            await logAttempts(user.id, [{ exercise_id: null, lesson_id: null, skill: 'vocabulary', answer: { word: word.word, typed: giveUp ? '' : text.trim().slice(0, 100), hinted }, is_correct: outcome === 'correct' }]);
            if (entry && isDue(entry)) {
                const history = needsHistory(entry) ? await fetchReviewHistory(user.id, entry.vocabulary_id) : undefined;
                await review.mutateAsync({ entry, rating: typingRating(outcome, hinted), mode: 'quiz', history });
            }
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const next = () => {
        if (index + 1 >= questions.length && user) {
            const score = Math.round(((questions.length - missed.length) / questions.length) * 100);
            void logProgress(user.id, { activity: 'vocabulary', ref_id: 'typing', items_count: questions.length, completed: true, score })
                .catch((e) => toast.error(errorMessage(e)))
                .finally(() => {
                    void qc.invalidateQueries({ queryKey: ['vocab-tracked'] });
                    void qc.invalidateQueries({ queryKey: ['dashboard'] });
                });
        }
        setIndex(index + 1);
        setText('');
        setHinted(false);
        setResult(null);
    };

    return (
        <form
            className="mx-auto max-w-xl"
            onSubmit={(e) => {
                e.preventDefault();
                if (text.trim()) void check();
            }}
        >
            <Progress value={index} max={questions.length} label="Tiến độ luyện gõ" className="mb-5" />
            <p className="text-sm text-muted">Gõ từ tiếng Anh có nghĩa:</p>
            <p className="mt-1 text-2xl font-semibold">{word.meaning_vi}</p>
            {word.part_of_speech && <p className="text-sm text-muted">{word.part_of_speech}</p>}
            {definition && <p className="mt-3 text-sm text-fg-2">{definition}</p>}
            {example && <p className="mt-1 text-sm text-muted italic">{example}</p>}
            {hinted && !result && <p className="mt-3 font-mono text-lg tracking-wider text-accent-text">{hintFor(word.word)}</p>}
            <Input
                ref={input}
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={result !== null}
                aria-label="Từ tiếng Anh"
                placeholder="Từ tiếng Anh…"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                lang="en"
                maxLength={100}
                className="mt-4 h-12 text-lg"
            />
            {result && (
                <div role="status" className={cn('mt-4 rounded-lg p-4 text-sm', result === 'correct' ? 'bg-success-soft' : result === 'close' ? 'bg-warning-soft' : 'bg-danger-soft')}>
                    <p className={cn('flex items-center gap-1.5 font-semibold', result === 'correct' ? 'text-success' : result === 'close' ? 'text-warning' : 'text-danger')}>
                        {result === 'correct' ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <XCircle className="h-4 w-4" aria-hidden />}
                        {result === 'correct' ? 'Chính xác!' : result === 'close' ? 'Gần đúng, sai một chỗ chính tả' : 'Chưa đúng'}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-1 text-lg font-semibold">
                        {word.word} {word.ipa && <span className="text-sm font-normal text-muted">{word.ipa}</span>} <SpeakButton text={word.word} />
                    </p>
                    {word.example_en && <p className="text-fg-2 italic">{word.example_en}</p>}
                </div>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
                {result ? (
                    <Button ref={nextButton} onClick={next}>{index + 1 >= questions.length ? 'Xem kết quả' : 'Từ tiếp theo'}</Button>
                ) : (
                    <>
                        <Button variant="ghost" onClick={() => void check(true)}>Không nhớ</Button>
                        <Button variant="outline" onClick={() => setHinted(true)} disabled={hinted}>
                            <Lightbulb className="h-4 w-4" aria-hidden /> Gợi ý
                        </Button>
                        <Button type="submit" disabled={!text.trim()}>Kiểm tra</Button>
                    </>
                )}
            </div>
        </form>
    );
}
