import { useState } from 'react';
import { useParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, Lightbulb, Mic, PartyPopper, Volume2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { SpeakButton } from '@/components/common/SpeakButton';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { Badge, EmptyState, Progress } from '@/components/ui/feedback';
import { ExerciseQuestion, TYPE_LABEL, type ExerciseResult } from '@/features/lessons/ExerciseRunner';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { punctuate } from '@/lib/answers';
import { errorMessage } from '@/lib/api';
import { celebrate } from '@/lib/celebrate';
import { cn } from '@/lib/cn';
import { browserTTS } from '@/lib/speech/tts';
import { useAuth } from '@/providers/AuthProvider';
import { saveUnit, trackUnitWords } from './api';
import { stages, units, words, type Unit } from './data';
import { buildPractice, type PracticeItem } from './practice';

const STEPS = ['Hiểu', 'Từ mới', 'Câu mẫu', 'Luyện tập', 'Tự nói'] as const;

function Understand({ unit }: { unit: Unit }) {
    const [wrong, right, why] = unit.mistake;
    return (
        <div className="space-y-5">
            <div>
                <p className="text-sm font-semibold">Học xong bài này bạn có thể:</p>
                <ul className="mt-2 space-y-1.5">
                    {unit.goals.map((g) => (
                        <li key={g} className="flex items-center gap-2 text-fg-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden /> {g}
                        </li>
                    ))}
                </ul>
            </div>
            <ol className="space-y-3">
                {unit.teach.map((t, i) => (
                    <li key={t} className="flex gap-3">
                        <span className="tabular mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-accent-text">{i + 1}</span>
                        <p className="leading-relaxed text-fg">{t}</p>
                    </li>
                ))}
            </ol>
            <div className="rounded-xl border-2 border-dashed border-accent/60 bg-accent-soft p-4 text-center">
                <p className="text-xs font-semibold text-accent-text uppercase">Công thức</p>
                <p className="mt-1 text-lg font-semibold text-fg">{unit.pattern}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <p className="flex items-start gap-2 rounded-lg bg-danger-soft p-3 text-sm">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-label="Sai" /> <span className="line-through decoration-danger/60">{wrong}</span>
                </p>
                <p className="flex items-start gap-2 rounded-lg bg-success-soft p-3 text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-label="Đúng" /> <strong>{right}</strong>
                </p>
            </div>
            <p className="text-sm text-fg-2">
                <strong>Vì sao?</strong> {why}
            </p>
        </div>
    );
}

function NewWords({ unit }: { unit: Unit }) {
    return (
        <div>
            <p className="mb-4 text-sm text-fg-2">Với mỗi từ: bấm loa nghe, nhắc lại thành tiếng ba lần, rồi đọc câu ví dụ.</p>
            <ul className="grid gap-3 sm:grid-cols-2">
                {unit.words.map((w) => (
                    <li key={w} className="flex items-start justify-between gap-2 rounded-xl border border-border bg-surface p-4 transition-[border-color,box-shadow] duration-200 hover:border-accent hover:shadow-card-hover">
                        <div className="min-w-0">
                            <p className="text-lg font-bold text-primary">{w}</p>
                            <p className="text-sm text-muted">{words[w].ipa}</p>
                            <p className="mt-1 font-medium">{words[w].vi}</p>
                            <p className="mt-1 text-sm text-fg-2">
                                {words[w].en} <span className="text-muted">({words[w].exVi})</span>
                            </p>
                        </div>
                        <SpeakButton text={w} label={`Nghe “${w}”`} size="icon" />
                    </li>
                ))}
            </ul>
            <p className="mt-4 flex gap-2 rounded-lg border border-border bg-surface-2 p-3 text-sm text-fg-2">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" aria-hidden />
                <span>
                    <strong>Mẹo phát âm:</strong> {unit.sound}
                </span>
            </p>
        </div>
    );
}

function Models({ unit }: { unit: Unit }) {
    const [vi, setVi] = useState(true);
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-fg-2">Nghe rồi đọc theo ngay, bắt chước cả ngữ điệu.</p>
                <Button variant="outline" size="sm" aria-pressed={!vi} onClick={() => setVi((v) => !v)}>
                    <Eye className="h-4 w-4" aria-hidden /> {vi ? 'Ẩn nghĩa' : 'Hiện nghĩa'}
                </Button>
            </div>
            <ul className="divide-y divide-border rounded-xl border border-border">
                {unit.sentences.map(([en, meaning]) => (
                    <li key={en} className="flex items-center gap-3 px-4 py-2.5">
                        <SpeakButton text={punctuate(en)} label={`Nghe “${en}”`} />
                        <div>
                            <p className="font-medium">{punctuate(en)}</p>
                            {vi && <p className="text-sm text-muted">{meaning}</p>}
                        </div>
                    </li>
                ))}
            </ul>
            <div>
                <h3 className="mb-3 font-semibold">Hội thoại</h3>
                <ul className="space-y-3">
                    {unit.dialogue.map(([who, en, meaning], i) => {
                        const mine = who !== unit.dialogue[0][0];
                        return (
                            <li key={`${i}-${en}`} className={cn('flex', mine && 'justify-end')}>
                                <div className={cn('max-w-[85%] rounded-2xl px-4 py-2.5', mine ? 'rounded-br-md bg-primary-soft' : 'rounded-bl-md bg-surface-2')}>
                                    <p className="text-xs font-semibold text-accent-text">{who}</p>
                                    <div className="flex items-start gap-1">
                                        <p className="font-medium">{en}</p>
                                        <SpeakButton text={en} label={`Nghe “${en}”`} />
                                    </div>
                                    {vi && <p className="text-sm text-muted">{meaning}</p>}
                                </div>
                            </li>
                        );
                    })}
                </ul>
                <p className="mt-3 text-sm text-fg-2">Đọc một mình cả hai vai, sau đó ẩn nghĩa và đọc lại lần nữa.</p>
            </div>
        </div>
    );
}

/** Mastery practice: a wrong question comes back at the end until it is answered right. */
function Practice({ unit, onDone }: { unit: Unit; onDone: (firstTries: ExerciseResult[]) => void }) {
    const [queue, setQueue] = useState<PracticeItem[]>(() => buildPractice(unit, { audio: browserTTS.isSupported() }));
    const [total] = useState(queue.length);
    const [turn, setTurn] = useState(0);
    const [firstTries, setFirstTries] = useState<ExerciseResult[]>([]);
    const item = queue[0];
    const again = turn >= total;
    const { exercise } = item;
    return (
        <ExerciseQuestion
            key={turn}
            exercise={exercise}
            nextLabel="Tiếp tục"
            header={
                <>
                    <div className="mb-3 flex items-center justify-between text-sm">
                        <span className="font-medium text-primary">{again ? 'Làm lại câu đã sai' : TYPE_LABEL[exercise.type]}</span>
                        <span className="tabular text-muted">còn {queue.length} câu</span>
                    </div>
                    <Progress value={total - Math.min(total, queue.length)} max={total} label="Tiến độ luyện tập" className="mb-5" />
                    {item.audio && (
                        <div className="mb-3 flex items-center gap-2">
                            <SpeakButton text={item.audio} size="icon" label={item.listen ? 'Nghe câu hỏi' : `Nghe “${item.audio}”`} />
                            {item.listen && (
                                <span className="flex items-center gap-1.5 text-sm text-muted">
                                    <Volume2 className="h-4 w-4" aria-hidden /> Bấm loa để nghe, nghe lại bao nhiêu lần cũng được
                                </span>
                            )}
                        </div>
                    )}
                </>
            }
            onNext={(result) => {
                const tries = again ? firstTries : [...firstTries, result];
                const rest = result.correct ? queue.slice(1) : [...queue.slice(1), item];
                setFirstTries(tries);
                if (rest.length === 0) return onDone(tries);
                setQueue(rest);
                setTurn(turn + 1);
            }}
        />
    );
}

function Produce({ unit }: { unit: Unit }) {
    const [shown, setShown] = useState(false);
    return (
        <div className="space-y-4">
            <p className="flex items-start gap-3 rounded-xl bg-primary-soft p-4 text-fg">
                <Mic className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /> {unit.task.vi}
            </p>
            <p className="text-sm text-fg-2">Hãy tự nói trước, sai cũng không sao. Nói xong mới xem câu mẫu rồi nói lại lần hai cho hay hơn.</p>
            {shown ? (
                <div className="animate-fade-in flex items-start gap-2 rounded-xl border border-border p-4">
                    <SpeakButton text={unit.task.model} label="Nghe câu mẫu" />
                    <p className="leading-relaxed">{unit.task.model}</p>
                </div>
            ) : (
                <Button variant="outline" onClick={() => setShown(true)}>
                    <Eye className="h-4 w-4" aria-hidden /> Tôi đã nói thử, xem câu mẫu
                </Button>
            )}
        </div>
    );
}

function Lesson({ unit }: { unit: Unit }) {
    const { user } = useAuth();
    const qc = useQueryClient();
    const [step, setStep] = useState(0);
    const [practised, setPractised] = useState<number | null>(null);
    const [saved, setSaved] = useState<number | null>(null);
    const [finished, setFinished] = useState(false);
    const number = units.indexOf(unit) + 1;
    const following = units[number];
    useStudyTimer('vocabulary', { refId: unit.id });

    const finishPractice = async (results: ExerciseResult[]) => {
        const score = Math.round((results.filter((r) => r.correct).length / results.length) * 100);
        setPractised(score);
        setStep(4);
        if (!user) return;
        try {
            await saveUnit(user.id, unit, results, score);
            setSaved(await trackUnitWords(user.id, unit));
        } catch (error) {
            toast.error(`Không lưu được kết quả: ${errorMessage(error)}`);
        } finally {
            for (const key of ['course-progress', 'dashboard', 'vocab-tracked']) void qc.invalidateQueries({ queryKey: [key] });
        }
    };

    return (
        <div className="space-y-5">
            <ButtonLink to="/app/course" variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" aria-hidden /> Lộ trình
            </ButtonLink>
            <PageHeader badges={<Badge tone="primary">Bài {number} · {stages.find((s) => s.id === unit.stage)?.title}</Badge>} title={unit.title} description={unit.goals.join(' · ')} />
            <ol className="flex gap-1.5" aria-label="Các bước của bài">
                {STEPS.map((label, i) => {
                    const reachable = i !== 4 || practised !== null;
                    return (
                        <li key={label} className="flex-1">
                            <button
                                type="button"
                                disabled={!reachable || finished}
                                aria-current={i === step && !finished ? 'step' : undefined}
                                onClick={() => setStep(i)}
                                className={cn('w-full rounded-lg px-1 pt-2 pb-1.5 text-xs font-medium transition-colors sm:text-sm', i === step && !finished ? 'bg-primary text-primary-fg' : 'bg-surface text-fg-2 shadow-card enabled:hover:bg-surface-2')}
                            >
                                {label}
                            </button>
                        </li>
                    );
                })}
            </ol>
            {finished ? (
                <Card className="pop-in">
                    <EmptyState
                        icon={<PartyPopper className="h-7 w-7" />}
                        title={`Hoàn thành bài ${number}!`}
                        description={`Bạn đúng ngay lần đầu ${practised ?? 0}% số câu.${saved ? ` ${saved} từ đã vào sổ từ và sẽ được hẹn ngày ôn.` : ''}`}
                        action={
                            <div className="flex flex-wrap justify-center gap-2">
                                {following ? (
                                    <ButtonLink to={`/app/course/${following.id}`}>
                                        Bài {number + 1}: {following.title} <ArrowRight className="h-4 w-4" aria-hidden />
                                    </ButtonLink>
                                ) : (
                                    <ButtonLink to="/app/grammar">Sang phần Ngữ pháp</ButtonLink>
                                )}
                                {unit.grammar && following && (
                                    <ButtonLink to={`/app/grammar/${unit.grammar}`} variant="outline">
                                        Đào sâu ngữ pháp bài này
                                    </ButtonLink>
                                )}
                            </div>
                        }
                    />
                </Card>
            ) : (
                <Card key={step} className="animate-fade-in">
                    <CardHeader title={`${step + 1}. ${STEPS[step]}`} />
                    <CardBody>
                        {step === 0 && <Understand unit={unit} />}
                        {step === 1 && <NewWords unit={unit} />}
                        {step === 2 && <Models unit={unit} />}
                        {step === 3 && <Practice unit={unit} onDone={(r) => void finishPractice(r)} />}
                        {step === 4 && <Produce unit={unit} />}
                        {step !== 3 && (
                            <div className="mt-6 flex justify-between gap-2 border-t border-border pt-4">
                                {step > 0 && step < 4 ? (
                                    <Button variant="ghost" onClick={() => setStep(step - 1)}>
                                        <ArrowLeft className="h-4 w-4" aria-hidden /> Quay lại
                                    </Button>
                                ) : (
                                    <span />
                                )}
                                <Button
                                    onClick={() => {
                                        if (step < 3) return setStep(step + 1);
                                        setFinished(true);
                                        celebrate();
                                    }}
                                >
                                    {step === 2 ? 'Vào luyện tập' : step === 4 ? 'Hoàn thành bài' : 'Tiếp tục'} <ArrowRight className="h-4 w-4" aria-hidden />
                                </Button>
                            </div>
                        )}
                    </CardBody>
                </Card>
            )}
        </div>
    );
}

export default function CourseUnitPage() {
    const { unitId } = useParams();
    const unit = units.find((u) => u.id === unitId);
    if (!unit) return <EmptyState title="Không tìm thấy bài học" action={<ButtonLink to="/app/course">Về lộ trình</ButtonLink>} />;
    return <Lesson key={unit.id} unit={unit} />;
}
