import { useState } from 'react';
import { useParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, BookA, BookOpenText, CheckCircle2, Eye, Lightbulb, MessagesSquare, Mic, PartyPopper, PencilLine, Puzzle, Target } from 'lucide-react';
import { toast } from 'sonner';
import { SpeakButton } from '@/components/common/SpeakButton';
import { Block, Contrast, DialogueLine, Formula, Stage, StudyHeader, toneAt } from '@/components/common/study';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { Badge, EmptyState } from '@/components/ui/feedback';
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
const STEP_ICONS = [BookOpenText, BookA, MessagesSquare, PencilLine, Mic];

function Understand({ unit }: { unit: Unit }) {
    const [wrong, right, why] = unit.mistake;
    return (
        <div className="space-y-6">
            <div>
                <p className="mb-3 text-lg font-extrabold">Học xong bài này bạn có thể:</p>
                <ul className="grid gap-3 sm:grid-cols-3">
                    {unit.goals.map((g, i) => (
                        <li key={g} data-tone={toneAt(i)} className="tone-block flex items-center gap-3 rounded-2xl p-4 text-base font-bold">
                            <span aria-hidden className="tone-cover flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-card">
                                <Target className="h-5 w-5" />
                            </span>
                            {g}
                        </li>
                    ))}
                </ul>
            </div>
            <ol className="space-y-3">
                {unit.teach.map((t, i) => (
                    <li key={t} className="flex items-start gap-4 rounded-2xl border-2 border-border bg-surface p-4 shadow-card sm:p-5">
                        <span className="tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-extrabold text-primary-fg shadow-card">{i + 1}</span>
                        <p className="self-center text-base leading-relaxed text-fg sm:text-[17px]">{t}</p>
                    </li>
                ))}
            </ol>
            <Block tone={5} icon={<Puzzle />} title="Công thức">
                <Formula text={unit.pattern} />
            </Block>
            <Contrast wrong={wrong} right={right} note={<><strong className="text-fg">Vì sao?</strong> {why}</>} />
        </div>
    );
}

function NewWords({ unit }: { unit: Unit }) {
    return (
        <div>
            <p className="mb-5 text-base text-fg-2">Với mỗi từ: bấm loa nghe, nhắc lại thành tiếng ba lần, rồi đọc câu ví dụ.</p>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {unit.words.map((w, i) => (
                    <li key={w} data-tone={toneAt(i)} className="tone-block flex flex-col overflow-hidden rounded-2xl shadow-card transition-[translate,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-card-hover">
                        <div className="flex items-center justify-between gap-2 px-4 pt-4">
                            <div className="min-w-0">
                                <p className="tone-ink text-2xl font-extrabold">{w}</p>
                                <p className="text-sm text-muted">{words[w].ipa}</p>
                            </div>
                            <SpeakButton text={w} label={`Nghe “${w}”`} size="icon" />
                        </div>
                        <p className="px-4 pt-2 pb-3 text-lg font-bold">{words[w].vi}</p>
                        <div className="mt-auto bg-surface px-4 py-3 text-[15px]">
                            <p className="font-medium text-fg">{words[w].en}</p>
                            <p className="text-muted">{words[w].exVi}</p>
                        </div>
                    </li>
                ))}
            </ul>
            <Block tone={4} icon={<Lightbulb />} title="Mẹo phát âm" className="mt-5">
                <p className="text-base text-fg">{unit.sound}</p>
            </Block>
        </div>
    );
}

function Models({ unit }: { unit: Unit }) {
    const [vi, setVi] = useState(true);
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <p className="text-base text-fg-2">Nghe rồi đọc theo ngay, bắt chước cả ngữ điệu.</p>
                <Button variant="outline" size="sm" aria-pressed={!vi} onClick={() => setVi((v) => !v)}>
                    <Eye className="h-4 w-4" aria-hidden /> {vi ? 'Ẩn nghĩa' : 'Hiện nghĩa'}
                </Button>
            </div>
            <ul className="grid gap-3 lg:grid-cols-2">
                {unit.sentences.map(([en, meaning], i) => (
                    <li key={en} data-tone={toneAt(i)} className="tone-block flex items-center gap-4 rounded-2xl p-4">
                        <SpeakButton text={punctuate(en)} label={`Nghe “${en}”`} size="icon" />
                        <div>
                            <p className="text-lg font-bold">{punctuate(en)}</p>
                            {vi && <p className="text-[15px] text-fg-2">{meaning}</p>}
                        </div>
                    </li>
                ))}
            </ul>
            <div>
                <h3 className="mb-4 flex items-center gap-2 text-lg font-extrabold"><MessagesSquare className="h-6 w-6 text-primary" aria-hidden /> Hội thoại</h3>
                <ul className="mx-auto max-w-3xl space-y-4">
                    {unit.dialogue.map(([who, en, meaning], i) => {
                        const mine = who !== unit.dialogue[0][0];
                        return (
                            <li key={`${i}-${en}`}>
                                <DialogueLine speaker={who} tone={mine ? 7 : 2} mine={mine}>
                                    <div className="flex items-center gap-2">
                                        <p className="text-[17px] font-semibold">{en}</p>
                                        <SpeakButton text={en} label={`Nghe “${en}”`} />
                                    </div>
                                    {vi && <p className="text-[15px] text-fg-2">{meaning}</p>}
                                </DialogueLine>
                            </li>
                        );
                    })}
                </ul>
                <p className="mt-4 text-base text-fg-2">Đọc một mình cả hai vai, sau đó ẩn nghĩa và đọc lại lần nữa.</p>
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
                <StudyHeader
                    label={again ? 'Làm lại câu đã sai' : TYPE_LABEL[exercise.type]}
                    count={`còn ${queue.length} câu`}
                    value={total - Math.min(total, queue.length)}
                    max={total}
                    progressLabel="Tiến độ luyện tập"
                />
            }
            tools={
                item.audio && (
                    <div className="flex flex-wrap items-center justify-center gap-3">
                        <SpeakButton text={item.audio} size="icon" label={item.listen ? 'Nghe câu hỏi' : `Nghe “${item.audio}”`} />
                        {item.listen && <span className="text-sm text-hero-muted">Bấm loa để nghe, nghe lại bao nhiêu lần cũng được</span>}
                    </div>
                )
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
        <div className="mx-auto max-w-3xl space-y-5 text-center">
            <Stage>
                <span aria-hidden className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/20">
                    <Mic className="h-8 w-8" />
                </span>
                <p className="text-xl leading-snug font-extrabold sm:text-2xl">{unit.task.vi}</p>
            </Stage>
            <p className="text-base text-fg-2">Hãy tự nói trước, sai cũng không sao. Nói xong mới xem câu mẫu rồi nói lại lần hai cho hay hơn.</p>
            {shown ? (
                <div data-tone={3} className="tone-block animate-fade-in flex items-center gap-4 rounded-2xl p-5 text-left">
                    <SpeakButton text={unit.task.model} label="Nghe câu mẫu" size="icon" />
                    <p className="text-lg leading-relaxed font-semibold">{unit.task.model}</p>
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
    const StepIcon = STEP_ICONS[step];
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
            <ol className="flex gap-1.5 rounded-2xl border border-border bg-surface p-2 shadow-card sm:gap-2" aria-label="Các bước của bài">
                {STEPS.map((label, i) => {
                    const Icon = STEP_ICONS[i];
                    const current = i === step && !finished;
                    const passed = finished || i < step;
                    const reachable = i !== 4 || practised !== null;
                    return (
                        <li key={label} className="flex-1">
                            <button
                                type="button"
                                disabled={!reachable || finished}
                                aria-current={i === step && !finished ? 'step' : undefined}
                                onClick={() => setStep(i)}
                                className={cn('flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl px-1 py-2.5 text-xs font-bold transition-colors sm:flex-row sm:gap-2 sm:text-[15px]', current ? 'bg-primary text-primary-fg shadow-card' : passed ? 'bg-primary-soft text-primary' : 'text-fg-2 enabled:hover:bg-primary-soft')}
                            >
                                {passed ? <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> : <Icon className="h-5 w-5 shrink-0" aria-hidden />}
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
                    <CardHeader title={`${step + 1}. ${STEPS[step]}`} icon={<StepIcon className="h-5 w-5" />} />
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
