import { useState, type ReactNode } from 'react';
import { CheckCircle2, RotateCcw, Undo2, XCircle } from 'lucide-react';
import { OptionTile, ScoreSummary, Stage, StudyHeader, Verdict, toneAt } from '@/components/common/study';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { celebrate } from '@/lib/celebrate';
import { cn } from '@/lib/cn';
import { correctAnswerText, gradeExercise, type ExerciseResponse, type ExerciseRow } from '@/lib/answers';

export type ExerciseResult = { exercise: ExerciseRow; response: ExerciseResponse; correct: boolean };

export const TYPE_LABEL: Record<ExerciseRow['type'], string> = {
    multiple_choice: 'Trắc nghiệm',
    comprehension: 'Câu hỏi hiểu',
    placement: 'Trắc nghiệm',
    fill_blank: 'Điền từ',
    reorder: 'Sắp xếp câu',
    error_correction: 'Sửa lỗi',
    dictation: 'Chính tả',
};

function ReorderInput({ tokens, value, onChange, disabled }: { tokens: string[]; value: number[]; onChange: (v: number[]) => void; disabled: boolean }) {
    return (
        <div>
            <div className="flex min-h-20 items-center rounded-2xl border-2 border-dashed border-primary/45 bg-primary-soft p-3" aria-label="Câu của bạn">
                {value.length === 0 ? (
                    <span className="px-1 text-base text-fg-2">Chọn các từ bên dưới theo đúng thứ tự…</span>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {value.map((i, pos) => (
                            <button
                                key={`${i}-${pos}`}
                                type="button"
                                disabled={disabled}
                                onClick={() => onChange(value.filter((_, p) => p !== pos))}
                                data-tone={toneAt(i)}
                                className="chunky pop-in mb-1 rounded-xl px-4 py-2 text-base font-bold"
                                aria-label={`Bỏ “${tokens[i]}”`}
                            >
                                {tokens[i]}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <div className="mt-5 flex min-h-14 flex-wrap justify-center gap-2.5">
                {tokens.map((t, i) =>
                    value.includes(i) ? null : (
                        <button
                            key={i}
                            type="button"
                            disabled={disabled}
                            onClick={() => onChange([...value, i])}
                            data-tone={toneAt(i)}
                            data-token
                            className="option-tile rounded-xl px-4 py-2 text-base font-bold"
                        >
                            {t}
                        </button>
                    ),
                )}
            </div>
        </div>
    );
}

/**
 * One question: answer, check, see the explanation, continue. Mount it with a
 * `key` per question so its state starts fresh.
 */
export function ExerciseQuestion({
    exercise,
    onNext,
    nextLabel,
    explanationLanguage = 'vi',
    header,
    tools,
}: {
    exercise: ExerciseRow;
    onNext: (result: ExerciseResult) => void | Promise<void>;
    nextLabel: string;
    explanationLanguage?: 'vi' | 'en';
    header?: ReactNode;
    /** Shown under the question, on the coloured stage (a loudspeaker, a hint). */
    tools?: ReactNode;
}) {
    const [choice, setChoice] = useState<number | null>(null);
    const [text, setText] = useState('');
    const [order, setOrder] = useState<number[]>([]);
    const [checked, setChecked] = useState<ExerciseResult | null>(null);
    const [moving, setMoving] = useState(false);
    const tokens = exercise.data.tokens ?? [];

    const response: ExerciseResponse =
        exercise.type === 'reorder' ? { order: order.map((i) => tokens[i]) } : exercise.data.options ? { index: choice ?? undefined } : { text };
    const canCheck = exercise.type === 'reorder' ? order.length === tokens.length : exercise.data.options ? choice !== null : text.trim().length > 0;
    const check = () => setChecked({ exercise, response, correct: gradeExercise(exercise, response) });
    const next = async () => {
        if (!checked || moving) return;
        setMoving(true);
        try {
            await onNext(checked);
        } finally {
            setMoving(false);
        }
    };
    const explanation = explanationLanguage === 'en' ? exercise.explanation_en ?? exercise.explanation_vi : exercise.explanation_vi ?? exercise.explanation_en;

    return (
        <div className="mx-auto max-w-3xl">
            {header}
            <Stage className="mb-6 flex min-h-32 flex-col items-center justify-center gap-3">
                <p data-testid="prompt" className={cn('leading-snug font-extrabold', exercise.prompt.length > 90 ? 'text-lg sm:text-xl' : 'text-xl sm:text-[28px]')}>
                    {exercise.prompt}
                </p>
                {exercise.type === 'error_correction' && <p className="text-base text-hero-muted">Câu trên có lỗi. Hãy viết lại câu đúng.</p>}
                {tools}
            </Stage>

            {exercise.data.options ? (
                <div className="grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label="Các lựa chọn">
                    {exercise.data.options.map((option, i) => (
                        <OptionTile
                            key={`${i}-${option}`}
                            role="radio"
                            index={i}
                            selected={choice === i}
                            state={!checked ? undefined : i === exercise.answer.index ? 'right' : i === choice ? 'wrong' : 'off'}
                            disabled={Boolean(checked)}
                            onClick={() => setChoice(i)}
                        >
                            {option}
                        </OptionTile>
                    ))}
                </div>
            ) : exercise.type === 'reorder' ? (
                <>
                    <ReorderInput tokens={tokens} value={order} onChange={setOrder} disabled={Boolean(checked)} />
                    {order.length > 0 && !checked && (
                        <Button variant="ghost" size="sm" className="mt-2" onClick={() => setOrder([])}>
                            <Undo2 className="h-3.5 w-3.5" aria-hidden /> Xóa
                        </Button>
                    )}
                </>
            ) : (
                <Input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    disabled={Boolean(checked)}
                    aria-label="Câu trả lời"
                    className="h-16 rounded-2xl border-2 px-5 text-center text-xl font-semibold"
                    placeholder={exercise.type === 'fill_blank' ? 'Từ cần điền…' : exercise.type === 'dictation' ? 'Viết câu bạn nghe được…' : 'Viết lại câu đúng…'}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && canCheck && !checked) check();
                    }}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                />
            )}

            {checked && (
                <Verdict kind={checked.correct ? 'right' : 'wrong'} title={checked.correct ? 'Chính xác!' : 'Chưa đúng'}>
                    {!checked.correct && <p className="font-bold text-fg">Đáp án: {correctAnswerText(exercise)}</p>}
                    {explanation && <p className="text-fg-2">{explanation}</p>}
                </Verdict>
            )}

            <div className="mt-6 flex justify-center">
                {checked ? (
                    <Button size="lg" className="w-full rounded-2xl sm:w-64" loading={moving} onClick={() => void next()}>
                        {nextLabel}
                    </Button>
                ) : (
                    <Button size="lg" className="w-full rounded-2xl sm:w-64" onClick={check} disabled={!canCheck}>
                        Kiểm tra
                    </Button>
                )}
            </div>
        </div>
    );
}

/** Runs a list of exercises one at a time with instant feedback and explanations. */
export function ExerciseRunner({
    exercises,
    onComplete,
    explanationLanguage = 'vi',
}: {
    exercises: ExerciseRow[];
    onComplete: (results: ExerciseResult[]) => void | Promise<void>;
    explanationLanguage?: 'vi' | 'en';
}) {
    const [index, setIndex] = useState(0);
    const [results, setResults] = useState<ExerciseResult[]>([]);
    const [finished, setFinished] = useState(false);

    if (exercises.length === 0) return <p className="text-sm text-muted">Bài học này chưa có bài tập.</p>;

    if (finished) {
        const correct = results.filter((r) => r.correct).length;
        return (
            <ScoreSummary
                correct={correct}
                total={results.length}
                unit="câu trả lời đúng"
                action={
                    <Button
                        onClick={() => {
                            setIndex(0);
                            setResults([]);
                            setFinished(false);
                        }}
                    >
                        <RotateCcw className="h-4 w-4" aria-hidden /> Làm lại
                    </Button>
                }
            >
                <ul className="space-y-3">
                    {results.map((r) => (
                        <li key={r.exercise.id} className={cn('flex items-start gap-3 rounded-2xl border-2 p-4 text-base', r.correct ? 'border-success/30 bg-success-soft' : 'border-danger/30 bg-danger-soft')}>
                            {r.correct ? <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-label="Đúng" /> : <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-danger" aria-label="Sai" />}
                            <div>
                                <p className="font-semibold">{r.exercise.type === 'reorder' ? correctAnswerText(r.exercise) : r.exercise.prompt}</p>
                                {!r.correct && <p className="mt-1 font-bold text-success">Đáp án: {correctAnswerText(r.exercise)}</p>}
                            </div>
                        </li>
                    ))}
                </ul>
            </ScoreSummary>
        );
    }

    const exercise = exercises[index];
    const last = index + 1 >= exercises.length;
    return (
        <ExerciseQuestion
            key={`${index}-${exercise.id}`}
            exercise={exercise}
            explanationLanguage={explanationLanguage}
            nextLabel={last ? 'Xem kết quả' : 'Câu tiếp theo'}
            header={
                <StudyHeader label={TYPE_LABEL[exercise.type]} count={`${index + 1}/${exercises.length}`} value={index} max={exercises.length} progressLabel="Tiến độ bài tập" />
            }
            onNext={async (result) => {
                const all = [...results, result];
                setResults(all);
                if (last) {
                    setFinished(true);
                    if (all.filter((r) => r.correct).length / all.length >= 0.8) celebrate();
                    await onComplete(all);
                } else setIndex(index + 1);
            }}
        />
    );
}
