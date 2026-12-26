import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Block, ScoreSummary, Stage, StudyHeader, Verdict } from '@/components/common/study';
import { SpeakButton } from '@/components/common/SpeakButton';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { Input } from '@/components/ui/form';
import { errorMessage } from '@/lib/api';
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
            <ScoreSummary
                correct={questions.length - missed.length}
                total={questions.length}
                unit="từ gõ đúng"
                action={
                    <Button
                        onClick={() => {
                            setQuestions(pick(tracked, catalog));
                            setMissed([]);
                            setIndex(0);
                        }}
                    >
                        <RotateCcw className="h-4 w-4" aria-hidden /> Luyện lượt mới
                    </Button>
                }
            >
                {missed.length > 0 && (
                    <Block tone={5} icon={<Lightbulb />} title="Từ cần gõ lại">
                        <ul className="space-y-2">
                            {missed.map((w) => (
                                <li key={w.id} className="flex items-center gap-3 rounded-xl bg-surface px-4 py-2.5 text-base">
                                    <span className="font-extrabold text-primary">{w.word}</span>
                                    <span className="min-w-0 flex-1 text-fg-2">{w.meaning_vi}</span>
                                    <SpeakButton text={w.word} />
                                </li>
                            ))}
                        </ul>
                    </Block>
                )}
            </ScoreSummary>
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
            className="mx-auto max-w-3xl"
            onSubmit={(e) => {
                e.preventDefault();
                if (text.trim()) void check();
            }}
        >
            <StudyHeader label="Gõ từ tiếng Anh có nghĩa" count={`${index + 1}/${questions.length}`} value={index} max={questions.length} progressLabel="Tiến độ luyện gõ" />
            <Stage>
                <p className="text-3xl font-extrabold sm:text-4xl">{word.meaning_vi}</p>
                {word.part_of_speech && <p className="mt-1 text-base text-hero-muted">{word.part_of_speech}</p>}
                {definition && <p className="mt-4 text-lg">{definition}</p>}
                {example && <p className="mt-1 text-lg italic">{example}</p>}
                {hinted && !result && <p className="mt-4 font-mono text-2xl font-bold tracking-widest text-primary">{hintFor(word.word)}</p>}
            </Stage>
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
                className="mt-6 h-16 rounded-2xl border-2 px-5 text-center text-2xl font-bold"
            />
            {result && (
                <Verdict kind={result === 'correct' ? 'right' : result === 'close' ? 'close' : 'wrong'} title={result === 'correct' ? 'Chính xác!' : result === 'close' ? 'Gần đúng, sai một chỗ chính tả' : 'Chưa đúng'}>
                    <p className="flex flex-wrap items-center gap-2 text-xl font-extrabold">
                        {word.word} {word.ipa && <span className="text-base font-normal text-muted">{word.ipa}</span>} <SpeakButton text={word.word} />
                    </p>
                    {word.example_en && <p className="text-fg-2 italic">{word.example_en}</p>}
                </Verdict>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
                {result ? (
                    <Button size="lg" className="w-full rounded-2xl sm:w-64" ref={nextButton} onClick={next}>{index + 1 >= questions.length ? 'Xem kết quả' : 'Từ tiếp theo'}</Button>
                ) : (
                    <>
                        <Button size="lg" variant="ghost" className="rounded-2xl" onClick={() => void check(true)}>Không nhớ</Button>
                        <Button size="lg" variant="outline" className="rounded-2xl" onClick={() => setHinted(true)} disabled={hinted}>
                            <Lightbulb className="h-4 w-4" aria-hidden /> Gợi ý
                        </Button>
                        <Button size="lg" className="rounded-2xl px-10" type="submit" disabled={!text.trim()}>Kiểm tra</Button>
                    </>
                )}
            </div>
        </form>
    );
}
