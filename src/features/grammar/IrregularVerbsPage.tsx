import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Dumbbell, Search } from 'lucide-react';
import { toast } from 'sonner';
import { SpeakButton } from '@/components/common/SpeakButton';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Input, Select } from '@/components/ui/form';
import { ExerciseRunner, type ExerciseResult } from '@/features/lessons/ExerciseRunner';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import type { ExerciseRow } from '@/lib/answers';
import { errorMessage } from '@/lib/api';
import { logAttempts, logProgress } from '@/lib/progress';
import { useAuth } from '@/providers/AuthProvider';
import { IRREGULAR_VERBS, PATTERNS, verbQuiz } from './irregular';

export default function IrregularVerbsPage() {
    const { user } = useAuth();
    const qc = useQueryClient();
    const [search, setSearch] = useState('');
    const [pattern, setPattern] = useState<string>('all');
    const [quiz, setQuiz] = useState<{ round: number; questions: ExerciseRow[] } | null>(null);
    useStudyTimer('grammar', { refId: 'irregular-verbs' });

    const verbs = useMemo(() => {
        const term = search.trim().toLowerCase();
        const group = PATTERNS.find((p) => p.id === pattern) ?? PATTERNS[0];
        return IRREGULAR_VERBS.filter((v) => group.test(v) && (!term || `${v.base} ${v.past} ${v.participle} ${v.vi}`.toLowerCase().includes(term)));
    }, [search, pattern]);

    const save = async (results: ExerciseResult[]) => {
        if (!user) return;
        try {
            await logAttempts(user.id, results.map((r) => ({ exercise_id: null, lesson_id: null, skill: 'grammar', answer: { quiz: r.exercise.id, ...r.response }, is_correct: r.correct })));
            await logProgress(user.id, { activity: 'grammar', ref_id: 'irregular-verbs', completed: true, score: Math.round((results.filter((r) => r.correct).length / results.length) * 100), items_count: results.length });
            void qc.invalidateQueries({ queryKey: ['dashboard'] });
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    return (
        <div className="space-y-5">
            <ButtonLink to="/app/grammar" variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" aria-hidden /> Ngữ pháp
            </ButtonLink>
            <PageHeader title="Động từ bất quy tắc" description={`${IRREGULAR_VERBS.length} động từ thường gặp nhất. Học theo nhóm cùng kiểu biến đổi, mỗi ngày năm từ.`} />
            {quiz && (
                <Card>
                    <CardHeader title="Luyện nhanh 10 câu" action={<Button variant="ghost" size="sm" onClick={() => setQuiz(null)}>Đóng</Button>} />
                    <CardBody>
                        <ExerciseRunner key={quiz.round} exercises={quiz.questions} onComplete={save} />
                    </CardBody>
                </Card>
            )}
            <Card>
                <div className="flex flex-col gap-2 border-b border-border p-4 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
                        <Input aria-label="Tìm động từ" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm theo tiếng Anh hoặc tiếng Việt…" className="pl-9" />
                    </div>
                    <Select aria-label="Kiểu biến đổi" value={pattern} onChange={(e) => setPattern(e.target.value)} className="sm:w-72">
                        {PATTERNS.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.label}
                            </option>
                        ))}
                    </Select>
                    <Button disabled={verbs.length === 0} onClick={() => setQuiz({ round: (quiz?.round ?? 0) + 1, questions: verbQuiz(verbs) })}>
                        <Dumbbell className="h-4 w-4" aria-hidden /> Luyện nhóm này
                    </Button>
                </div>
                {verbs.length === 0 ? (
                    <EmptyState title="Không tìm thấy động từ nào" description="Thử từ khác hoặc chọn “Tất cả”." />
                ) : (
                    <table className="w-full text-left text-sm sm:text-base">
                        <thead className="bg-primary text-sm text-primary-fg">
                            <tr>
                                <th className="px-3 py-2 sm:px-4">V1</th>
                                <th className="px-2 py-2">V2</th>
                                <th className="px-2 py-2">V3</th>
                                <th className="px-2 py-2">Nghĩa</th>
                                <th className="w-10 px-1 py-2">
                                    <span className="sr-only">Nghe</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {verbs.map((v) => (
                                <tr key={v.base} className="odd:bg-primary-soft/50 hover:bg-primary-soft">
                                    <td className="px-3 py-3 text-base font-extrabold sm:px-4 sm:text-lg">{v.base}</td>
                                    <td className="px-2 py-3 font-semibold text-primary">{v.past.replace('/', ' / ')}</td>
                                    <td className="px-2 py-3 font-semibold text-accent-text">{v.participle.replace('/', ' / ')}</td>
                                    <td className="px-2 py-2 text-fg-2">{v.vi}</td>
                                    <td className="px-1 py-1">
                                        <SpeakButton text={`${v.base}, ${v.past.replace('/', ', ')}, ${v.participle.replace('/', ', ')}`} label={`Nghe ${v.base}`} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Card>
        </div>
    );
}
