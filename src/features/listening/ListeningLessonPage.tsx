import { useState } from 'react';
import { useParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Eye, EyeOff, Pause, Play, Repeat, SkipBack, SkipForward, Volume2, Headphones, CircleHelp, Keyboard } from 'lucide-react';
import { toast } from 'sonner';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/form';
import { Alert, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Tabs } from '@/components/ui/tabs';
import { DialogueLine, Stage, StudyHeader, Verdict, toneAt } from '@/components/common/study';
import { FeatureArt } from '@/components/decor/FeatureArt';
import { LevelBadge } from '@/components/common/LevelTile';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useLearnerContext } from '@/hooks/useUserData';
import { errorMessage } from '@/lib/api';
import { cn } from '@/lib/cn';
import { logAttempts } from '@/lib/progress';
import { alignWords, matchScore, type WordMatch } from '@/lib/text-compare';
import { AlignmentView } from '@/components/common/AlignmentView';
import { useAuth } from '@/providers/AuthProvider';
import { ExerciseRunner } from '@/features/lessons/ExerciseRunner';
import { saveLessonResults } from '@/features/lessons/LessonList';
import { useLesson, type ListeningContent } from '@/features/lessons/api';
import { useScriptPlayer } from './useScriptPlayer';

const RATES = ['0.75', '1', '1.25'] as const;

function Dictation({ sentences, onSpeak, onResult }: { sentences: string[]; onSpeak: (t: string) => void; onResult: (r: { sentence: string; typed: string; score: number }) => void }) {
    const [i, setI] = useState(0);
    const [typed, setTyped] = useState('');
    const [result, setResult] = useState<WordMatch[] | null>(null);
    if (sentences.length === 0) return null;
    const sentence = sentences[i];
    return (
        <div className="mx-auto max-w-3xl space-y-5">
            <StudyHeader label="Nghe và gõ lại" count={`Câu ${i + 1}/${sentences.length}`} value={i} max={sentences.length} progressLabel="Tiến độ chính tả" />
            <Stage>
                <button type="button" onClick={() => onSpeak(sentence)} aria-label="Phát câu" className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-fg shadow-card-hover transition-transform hover:scale-105 active:scale-95">
                    <Volume2 className="h-9 w-9" aria-hidden />
                </button>
                <p className="mt-4 text-base text-hero-muted">Bấm loa, rồi gõ lại chính xác những gì bạn nghe được.</p>
            </Stage>
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Gõ câu bạn nghe được…" disabled={result !== null} aria-label="Câu bạn nghe được" autoComplete="off" spellCheck={false} className="h-16 rounded-2xl border-2 px-5 text-center text-lg font-semibold" />
            {result && (
                <Verdict kind={matchScore(result) >= 90 ? 'right' : matchScore(result) >= 60 ? 'close' : 'wrong'} title={`Khớp ${matchScore(result)}%`}>
                    <AlignmentView alignment={result} />
                    <p>
                        Đáp án: <span className="font-bold">{sentence}</span>
                    </p>
                </Verdict>
            )}
            <div className="flex justify-center">
                {result ? (
                    i + 1 < sentences.length && (
                        <Button
                            size="lg"
                            className="w-full rounded-2xl sm:w-64"
                            onClick={() => {
                                setI(i + 1);
                                setTyped('');
                                setResult(null);
                            }}
                        >
                            Câu tiếp theo
                        </Button>
                    )
                ) : (
                    <Button
                        size="lg"
                        className="w-full rounded-2xl sm:w-64"
                        disabled={!typed.trim()}
                        onClick={() => {
                            const alignment = alignWords(sentence, typed);
                            setResult(alignment);
                            onResult({ sentence, typed, score: matchScore(alignment) });
                        }}
                    >
                        Kiểm tra
                    </Button>
                )}
            </div>
        </div>
    );
}

export default function ListeningLessonPage() {
    const { lessonId } = useParams();
    const { user } = useAuth();
    const learner = useLearnerContext();
    const qc = useQueryClient();
    const query = useLesson<ListeningContent>(lessonId);
    const [rate, setRate] = useState<(typeof RATES)[number]>('1');
    const [showTranscript, setShowTranscript] = useState(false);
    const lines = query.data?.lesson.content.script ?? [];
    const player = useScriptPlayer(lines, { rate: Number(rate), preferredVoice: learner.ttsVoice });
    useStudyTimer('listening', { refId: lessonId, forceActive: player.playing });

    if (query.isLoading) return <Skeleton className="h-96 w-full" />;
    if (query.isError) return <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />;
    if (!query.data) return <EmptyState title="Không tìm thấy bài nghe" action={<ButtonLink to="/app/listening">Về danh sách</ButtonLink>} />;
    const { lesson, exercises } = query.data;
    const speakers = [...new Set(lines.map((l) => l.speaker))];

    return (
        <div className="space-y-6">
            <ButtonLink to="/app/listening" variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" aria-hidden /> Luyện nghe
            </ButtonLink>
            <PageHeader badges={<LevelBadge level={lesson.level} />} title={lesson.title} description={lesson.title_vi} />

            <Card>
                <CardHeader
                    title="Bài nghe"
                    icon={<Headphones className="h-5 w-5" />}
                    description={player.recordedCount === lines.length && lines.length > 0 ? 'Phát bản thu âm của bài học.' : player.recordedCount > 0 ? 'Ưu tiên bản thu âm; các câu chưa có audio dùng giọng máy.' : 'Bài này dùng giọng máy của thiết bị. Chưa có bản thu âm tự nhiên.'}
                    action={
                        <Button variant="ghost" size="sm" onClick={() => setShowTranscript((s) => !s)} aria-pressed={showTranscript}>
                            {showTranscript ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                            {showTranscript ? 'Ẩn transcript' : 'Hiện transcript'}
                        </Button>
                    }
                />
                <CardBody className="space-y-4">
                    {player.error && <Alert tone="warning">{player.error} {player.ttsSupported && <Button size="sm" variant="outline" onClick={player.retryWithTts}>Nghe câu bằng giọng máy</Button>}</Alert>}
                    {!player.supported ? (
                        <Alert tone="warning">Trình duyệt này không hỗ trợ đọc văn bản (speech synthesis). Bạn vẫn có thể đọc transcript và làm bài tập.</Alert>
                    ) : (
                        <Stage>
                            <FeatureArt feature="listening" className="mx-auto h-24" />
                            <div className="mx-auto mt-4 flex max-w-xl gap-1" aria-hidden>
                                {lines.map((_, i) => (
                                    <span key={i} className={cn('h-2 flex-1 rounded-full transition-colors', i <= player.current ? 'bg-[#ffd34d]' : 'bg-white/25')} />
                                ))}
                            </div>
                            <p className="tabular mt-2 text-sm font-semibold text-hero-muted">
                                {player.current >= 0 ? `Câu ${player.current + 1}/${lines.length}` : `${lines.length} câu`}
                            </p>
                            <div className="mt-4 flex items-center justify-center gap-4">
                                <Button variant="outline" size="icon" className="h-12 w-12 rounded-full" onClick={player.previous} aria-label="Câu trước" disabled={player.current <= 0}>
                                    <SkipBack className="h-5 w-5" />
                                </Button>
                                <Button className="h-20 w-20 rounded-full" onClick={player.playing ? player.pause : player.play} aria-label={player.playing ? 'Tạm dừng' : player.current >= 0 ? 'Phát tiếp' : 'Phát'}>
                                    {player.playing ? <Pause className="h-9 w-9" /> : <Play className="ml-1 h-9 w-9" />}
                                </Button>
                                <Button variant="outline" size="icon" className="h-12 w-12 rounded-full" onClick={player.next} aria-label="Câu sau" disabled={player.current >= lines.length - 1}>
                                    <SkipForward className="h-5 w-5" />
                                </Button>
                            </div>
                            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                                <Tabs label="Tốc độ" value={rate} onChange={setRate} items={RATES.map((r) => ({ value: r, label: `${r}×` }))} />
                                <Button variant="outline" onClick={() => player.playLine(Math.max(0, player.current))} disabled={player.current < 0}>
                                    <Repeat className="h-4 w-4" aria-hidden /> Nghe lại câu
                                </Button>
                            </div>
                        </Stage>
                    )}
                    {showTranscript && (
                        <ol className="mx-auto max-w-3xl space-y-4 pt-2">
                            {lines.map((line, i) => {
                                const voice = speakers.indexOf(line.speaker);
                                return (
                                    <li key={i}>
                                        <DialogueLine speaker={line.speaker} tone={toneAt(voice)} mine={voice % 2 === 1} active={player.current === i}>
                                            <button type="button" onClick={() => player.playLine(i)} className="text-left text-[17px] font-medium hover:underline">
                                                {line.text}
                                            </button>
                                        </DialogueLine>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </CardBody>
            </Card>

            <Card>
                <CardHeader title="Câu hỏi nghe hiểu" icon={<CircleHelp className="h-5 w-5" />} />
                <CardBody>
                    <ExerciseRunner
                        exercises={exercises}
                        explanationLanguage={learner.explanationLanguage}
                        onComplete={async (results) => {
                            if (!user) return;
                            try {
                                const score = await saveLessonResults(user.id, 'listening', lesson.id, results);
                                toast.success(`Đã lưu kết quả: ${score}%`);
                                void qc.invalidateQueries({ queryKey: ['completed-lessons'] });
                            } catch (error) {
                                toast.error(`Không lưu được kết quả: ${errorMessage(error)}`);
                            }
                        }}
                    />
                </CardBody>
            </Card>

            {lesson.content.dictation.length > 0 && (
                <Card>
                    <CardHeader title="Nghe chính tả" icon={<Keyboard className="h-5 w-5" />} />
                    <CardBody>
                        <Dictation
                            sentences={lesson.content.dictation}
                            onSpeak={player.speakText}
                            onResult={(r) => {
                                if (!user) return;
                                void logAttempts(user.id, [
                                    { exercise_id: null, lesson_id: lesson.id, skill: 'listening', answer: { typed: r.typed.slice(0, 500) }, is_correct: r.score >= 90, score: r.score },
                                ]).catch(() => {});
                            }}
                        />
                    </CardBody>
                </Card>
            )}
        </div>
    );
}
