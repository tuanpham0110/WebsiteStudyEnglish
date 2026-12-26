import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Drama } from 'lucide-react';
import { toast } from 'sonner';
import { PeachTree } from '@/components/decor/TetArt';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { ExerciseRunner, type ExerciseResult } from '@/features/lessons/ExerciseRunner';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { errorMessage } from '@/lib/api';
import { logAttempts, logProgress } from '@/lib/progress';
import { currentTet, lunarYear, tetMessage } from '@/lib/season';
import { useAuth } from '@/providers/AuthProvider';
import { TET_QUIZ } from './content';
import { LuckyPick } from './LuckyPick';
import { TetWords } from './TetWords';
import { WishCard } from './WishCard';

export default function TetPage() {
    const { user } = useAuth();
    const qc = useQueryClient();
    const [now] = useState(() => new Date());
    const tet = currentTet(now);
    useStudyTimer('vocabulary');

    const saveQuiz = async (results: ExerciseResult[]) => {
        if (!user) return;
        const correct = results.filter((r) => r.correct).length;
        try {
            // These questions live in the app, not in the exercises table: no exercise id to reference.
            await logAttempts(user.id, results.map((r) => ({ exercise_id: null, lesson_id: null, skill: 'vocabulary', answer: { quiz: r.exercise.id, ...r.response }, is_correct: r.correct })));
            await logProgress(user.id, { activity: 'vocabulary', ref_id: 'tet-quiz', items_count: results.length, completed: true, score: Math.round((correct / results.length) * 100) });
            void qc.invalidateQueries({ queryKey: ['dashboard'] });
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <PeachTree className="h-24 w-auto shrink-0" />
                <PageHeader className="mb-0" title="Góc Tết" description={tet ? `${tetMessage(tet).title}. Học tiếng Anh qua phong tục và lời chúc ngày Tết.` : 'Học tiếng Anh qua phong tục và lời chúc ngày Tết.'} />
            </div>
            {user && <LuckyPick key={user.id} userId={user.id} />}
            <WishCard year={tet ?? lunarYear(now.getFullYear())} />
            <div className="grid items-start gap-6 lg:grid-cols-2">
                <TetWords />
                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Đố vui ngày Tết" description={`${TET_QUIZ.length} câu về phong tục, từ vựng và ngữ pháp.`} />
                        <CardBody>
                            <ExerciseRunner exercises={TET_QUIZ} onComplete={saveQuiz} />
                        </CardBody>
                    </Card>
                    <Card>
                        <CardHeader icon={<Drama className="h-5 w-5" aria-hidden />} title="Đưa bạn về ăn Tết" description="AI vào vai Emma, người bạn Anh lần đầu ăn Tết ở nhà bạn. Hãy giải thích phong tục bằng tiếng Anh." />
                        <CardBody>
                            <ButtonLink to="/app/roleplay/tet-visit">Bắt đầu nhập vai</ButtonLink>
                        </CardBody>
                    </Card>
                </div>
            </div>
        </div>
    );
}
