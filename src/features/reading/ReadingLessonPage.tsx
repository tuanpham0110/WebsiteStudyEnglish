import { Fragment, useState } from 'react';
import { useParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, BookOpenText, ChevronDown, CircleHelp, ScrollText, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button, ButtonLink } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { SpeakButton } from '@/components/common/SpeakButton';
import { Block, toneAt } from '@/components/common/study';
import { LevelBadge } from '@/components/common/LevelTile';
import { SaveOfflineButton } from '@/components/common/SaveOfflineButton';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useLearnerContext } from '@/hooks/useUserData';
import { errorMessage } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useAuth } from '@/providers/AuthProvider';
import { ExerciseRunner } from '@/features/lessons/ExerciseRunner';
import { saveLessonResults } from '@/features/lessons/LessonList';
import { useLesson, type ReadingContent } from '@/features/lessons/api';
import { WordLookup } from './WordLookup';

function sentenceAround(paragraph: string, index: number) {
    const before = paragraph.lastIndexOf('.', index);
    const after = paragraph.indexOf('.', index);
    return paragraph.slice(before + 1, after === -1 ? undefined : after + 1).trim();
}

export default function ReadingLessonPage() {
    const { lessonId } = useParams();
    const { user } = useAuth();
    const learner = useLearnerContext();
    const qc = useQueryClient();
    const query = useLesson<ReadingContent>(lessonId);
    const [lookup, setLookup] = useState<{ word: string; context: string; at?: string } | null>(null);
    const [showSummary, setShowSummary] = useState(false);
    useStudyTimer('reading', { refId: lessonId });

    if (query.isLoading) return <Skeleton className="h-96 w-full" />;
    if (query.isError) return <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />;
    if (!query.data) return <EmptyState title="Không tìm thấy bài đọc" action={<ButtonLink to="/app/reading">Về danh sách</ButtonLink>} />;
    const { lesson, exercises } = query.data;
    const paragraphs = lesson.content.passage.split(/\n\s*\n/);

    return (
        <div className="space-y-6">
            <ButtonLink to="/app/reading" variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" aria-hidden /> Đọc hiểu
            </ButtonLink>
            <PageHeader
                badges={
                    <>
                        <LevelBadge level={lesson.level} />
                        <Badge>{lesson.content.wordCount} từ</Badge>
                    </>
                }
                title={lesson.title}
                description={lesson.title_vi}
                actions={<SaveOfflineButton item={{ id: `reading-${lesson.id}`, kind: 'reading', title: lesson.title, passage: lesson.content.passage, summary: lesson.content.summaryVi }} />}
            />

            <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
                <Card>
                    <CardHeader icon={<BookOpenText className="h-5 w-5" />} title="Bài đọc" description="Nhấn vào một từ để tra nghĩa." action={<SpeakButton text={lesson.content.passage} label="Nghe cả bài" />} />
                    <CardBody className="space-y-6 px-5 py-6 text-lg leading-9 sm:px-8">
                        {paragraphs.map((p, pi) => (
                            <div key={pi} className="flex gap-4">
                                <span aria-hidden data-tone={toneAt(pi)} className="tone-cover mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold sm:flex">
                                    {pi + 1}
                                </span>
                                <p>
                                {p.split(/(\s+)/).map((token, ti) => {
                                    if (/^\s+$/.test(token) || !/[A-Za-z]/.test(token)) return <Fragment key={ti}>{token}</Fragment>;
                                    const word = token.replace(/^[^A-Za-z]+|[^A-Za-z'’-]+$/g, '');
                                    const offset = p.split(/(\s+)/).slice(0, ti).join('').length;
                                    return (
                                        <Fragment key={ti}>
                                            {token.slice(0, token.indexOf(word))}
                                            <button
                                                type="button"
                                                tabIndex={-1}
                                                onClick={() => setLookup({ word, context: sentenceAround(p, offset), at: `${pi}-${ti}` })}
                                                className={cn('rounded-md px-0.5 transition-colors hover:bg-accent-soft hover:text-accent-text', lookup?.at === `${pi}-${ti}` && 'bg-primary font-semibold text-primary-fg hover:bg-primary hover:text-primary-fg')}
                                            >
                                                {word}
                                            </button>
                                            {token.slice(token.indexOf(word) + word.length)}
                                        </Fragment>
                                    );
                                })}
                                </p>
                            </div>
                        ))}
                    </CardBody>
                </Card>

                <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
                    {lookup ? (
                        // On phones it floats above the menu, next to the word that was tapped.
                        <div className="max-lg:fixed max-lg:inset-x-3 max-lg:bottom-20 max-lg:z-40 max-lg:max-h-[55dvh] max-lg:overflow-y-auto">
                            <WordLookup key={lookup.word} word={lookup.word} context={lookup.context} onClose={() => setLookup(null)} />
                        </div>
                    ) : (
                        <Block tone={2} icon={<Search />} title="Tra từ">
                            <p className="text-base text-fg-2">Chọn một từ trong bài để xem nghĩa, phát âm và lưu vào sổ từ.</p>
                            <form
                                className="mt-3 flex gap-2"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    const value = new FormData(e.currentTarget).get('word')?.toString().trim();
                                    if (value) setLookup({ word: value, context: lesson.content.passage.slice(0, 600) });
                                }}
                            >
                                <label htmlFor="lookup-word" className="sr-only">
                                    Tra từ
                                </label>
                                <Input id="lookup-word" name="word" placeholder="Gõ từ cần tra…" maxLength={80} />
                                <Button type="submit">
                                    Tra
                                </Button>
                            </form>
                        </Block>
                    )}
                    <section data-tone={5} className="tone-block rounded-2xl">
                        <button type="button" className="tone-ink flex w-full items-center gap-3 p-4 text-left text-lg font-extrabold" onClick={() => setShowSummary((s) => !s)} aria-expanded={showSummary}>
                            <span aria-hidden className="tone-cover flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-card"><ScrollText className="h-5 w-5" /></span>
                            <span className="flex-1">Tóm tắt (tiếng Việt)</span>
                            <ChevronDown className={showSummary ? 'h-5 w-5 rotate-180 transition-transform' : 'h-5 w-5 transition-transform'} aria-hidden />
                        </button>
                        {showSummary && <p className="px-5 pb-5 text-base leading-relaxed text-fg">{lesson.content.summaryVi}</p>}
                    </section>
                </div>
            </div>

            <Card>
                <CardHeader title="Câu hỏi đọc hiểu" icon={<CircleHelp className="h-5 w-5" />} />
                <CardBody>
                    <ExerciseRunner
                        exercises={exercises}
                        explanationLanguage={learner.explanationLanguage}
                        onComplete={async (results) => {
                            if (!user) return;
                            try {
                                const score = await saveLessonResults(user.id, 'reading', lesson.id, results);
                                toast.success(`Đã lưu kết quả: ${score}%`);
                                void qc.invalidateQueries({ queryKey: ['completed-lessons'] });
                            } catch (error) {
                                toast.error(`Không lưu được kết quả: ${errorMessage(error)}`);
                            }
                        }}
                    />
                </CardBody>
            </Card>
        </div>
    );
}
