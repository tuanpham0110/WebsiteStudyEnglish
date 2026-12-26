import { useState } from 'react';
import { useParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Lightbulb, PencilLine, Puzzle, BookOpenText } from 'lucide-react';
import { toast } from 'sonner';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Tabs } from '@/components/ui/tabs';
import { Block, Contrast, Explained, Formula } from '@/components/common/study';
import { LevelBadge } from '@/components/common/LevelTile';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useLearnerContext } from '@/hooks/useUserData';
import { errorMessage } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import { ExerciseRunner } from '@/features/lessons/ExerciseRunner';
import { saveLessonResults } from '@/features/lessons/LessonList';
import { useLesson, type GrammarContent } from '@/features/lessons/api';

export default function GrammarLessonPage() {
    const { lessonId } = useParams();
    const { user } = useAuth();
    const learner = useLearnerContext();
    const qc = useQueryClient();
    const query = useLesson<GrammarContent>(lessonId);
    const [lang, setLang] = useState<'vi' | 'en'>(learner.explanationLanguage);
    useStudyTimer('grammar', { refId: lessonId });

    if (query.isLoading) return <Skeleton className="h-96 w-full" />;
    if (query.isError) return <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />;
    if (!query.data) return <EmptyState title="Không tìm thấy bài học" action={<ButtonLink to="/app/grammar">Về danh sách</ButtonLink>} />;
    const { lesson, exercises } = query.data;
    const c = lesson.content;

    return (
        <div className="space-y-6">
            <ButtonLink to="/app/grammar" variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" aria-hidden /> Ngữ pháp
            </ButtonLink>
            <PageHeader badges={<LevelBadge level={lesson.level} />} title={lesson.title_vi ?? lesson.title} description={lesson.title_vi ? lesson.title : undefined} />

            <Card>
                <CardHeader
                    title="Giải thích"
                    icon={<BookOpenText className="h-5 w-5" />}
                    action={
                        <Tabs
                            label="Ngôn ngữ giải thích"
                            value={lang}
                            onChange={setLang}
                            items={[
                                { value: 'vi', label: 'Tiếng Việt' },
                                { value: 'en', label: 'English' },
                            ]}
                        />
                    }
                />
                <CardBody className="space-y-6">
                    <Explained text={lang === 'vi' ? c.explanationVi : c.explanationEn} />
                    <Block tone={8} icon={<Puzzle />} title="Cấu trúc">
                        <ul className="grid gap-x-8 gap-y-1 lg:grid-cols-2">
                            {c.structure.map((s, i) => (
                                <li key={`${i}-${s}`}>
                                    <Formula text={s} />
                                </li>
                            ))}
                        </ul>
                    </Block>
                    <div>
                        <h3 className="mb-3 text-lg font-extrabold">Ví dụ đúng và sai</h3>
                        <ul className="grid items-start gap-4 lg:grid-cols-2">
                            {c.examples.map((ex) => (
                                <li key={ex.en}>
                                    <Contrast wrong={ex.correct ? undefined : ex.en} right={ex.correct ? ex.en : ex.fix} translation={ex.vi} note={ex.note} />
                                </li>
                            ))}
                        </ul>
                    </div>
                    {c.tips.length > 0 && (
                        <Block tone={5} icon={<Lightbulb />} title="Mẹo nhớ">
                            <div className="space-y-1.5 text-base text-fg">
                                {c.tips.map((tip) => (
                                    <p key={tip}>{tip}</p>
                                ))}
                            </div>
                        </Block>
                    )}
                </CardBody>
            </Card>

            <Card>
                <CardHeader title="Bài tập" icon={<PencilLine className="h-5 w-5" />} description="Kết quả được lưu vào tiến độ của bạn." />
                <CardBody>
                    <ExerciseRunner
                        exercises={exercises}
                        explanationLanguage={lang}
                        onComplete={async (results) => {
                            if (!user) return;
                            try {
                                const score = await saveLessonResults(user.id, 'grammar', lesson.id, results);
                                toast.success(`Đã lưu kết quả: ${score}%`);
                                void qc.invalidateQueries({ queryKey: ['completed-lessons'] });
                                void qc.invalidateQueries({ queryKey: ['dashboard'] });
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
