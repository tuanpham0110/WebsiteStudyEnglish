import { Link } from 'react-router';
import { Brain, CheckCircle2, Ear, Languages, Mic, Play, Repeat2, Target } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { ErrorState, Progress } from '@/components/ui/feedback';
import { errorMessage } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useCourseProgress } from './progress';
import { nextUnit, stages, units, words } from './data';

const METHOD = [
    { icon: Target, title: 'Mục tiêu rõ ràng', text: 'Mỗi bài trả lời “học xong tôi nói được gì?”, chứ không chỉ học quy tắc.' },
    { icon: Languages, title: 'So sánh với tiếng Việt', text: 'Chỉ ra đúng chỗ người Việt hay sai: bỏ “is”, quên -s, đặt từ hỏi ở cuối.' },
    { icon: Ear, title: 'Nghe trước, nói sau', text: 'Mỗi từ, mỗi câu đều nghe được, kèm mẹo đặt lưỡi và môi.' },
    { icon: Brain, title: 'Tự nhớ lại', text: 'Chọn nghĩa, nghe, ghép câu rồi tự viết. Tự nhớ lại giúp nhớ lâu hơn đọc lại.' },
    { icon: Repeat2, title: 'Ôn xen kẽ và ngắt quãng', text: 'Câu sai quay lại đến khi đúng. Từ cũ trộn vào bài mới và được hẹn ngày ôn.' },
    { icon: Mic, title: 'Kết thúc bằng nói', text: 'Bài nào cũng có một nhiệm vụ nói về chính bạn, kèm câu mẫu để đối chiếu.' },
];

export default function CoursePage() {
    const progress = useCourseProgress();
    const done = progress.data ?? new Map<string, number>();
    const next = nextUnit(done);
    const finished = units.filter((u) => done.has(u.id)).length;

    return (
        <div className="space-y-6">
            <PageHeader
                title="Lộ trình từ số 0"
                description={`${units.length} bài, ${Object.keys(words).length} từ. Dành cho người chưa biết gì: mỗi bài khoảng 10–15 phút, giải thích hoàn toàn bằng tiếng Việt.`}
                actions={
                    progress.isSuccess && (
                        <ButtonLink to={`/app/course/${(next ?? units[0]).id}`}>
                            <Play className="h-4 w-4" aria-hidden /> {finished === 0 ? 'Bắt đầu bài 1' : next ? `Học tiếp bài ${units.indexOf(next) + 1}` : 'Ôn lại từ đầu'}
                        </ButtonLink>
                    )
                }
            />
            {progress.isError && (
                <Card>
                    <ErrorState message={errorMessage(progress.error)} onRetry={() => void progress.refetch()} />
                </Card>
            )}
            <Card>
                <CardBody className="flex items-center gap-4">
                    <p className="tabular shrink-0 text-2xl font-bold text-primary">
                        {finished}/{units.length}
                    </p>
                    <div className="flex-1">
                        <Progress value={finished} max={units.length} label="Số bài đã học" />
                        <p className="mt-1.5 text-xs text-muted">{next ? `Tiếp theo: ${next.title}` : 'Bạn đã học hết lộ trình. Hãy chuyển sang Ngữ pháp A2, Đọc và Nghe.'}</p>
                    </div>
                </CardBody>
            </Card>

            {stages.map((stage) => (
                <section key={stage.id} aria-labelledby={`stage-${stage.id}`}>
                    <div className="mb-3">
                        <h2 id={`stage-${stage.id}`} className="text-xl font-bold text-fg">
                            Chặng {stage.id}. {stage.title}
                        </h2>
                        <p className="text-sm text-fg-2">{stage.description}</p>
                    </div>
                    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {units.map((unit, i) => {
                            if (unit.stage !== stage.id) return null;
                            const score = done.get(unit.id);
                            const isNext = progress.isSuccess && unit === next;
                            return (
                                <li key={unit.id}>
                                    <Link to={`/app/course/${unit.id}`} className="group block h-full rounded-xl">
                                        <Card interactive data-tone={[3, 5, 4][stage.id - 1] ?? 2} className={cn('tone-wash flex h-full gap-3 p-4', isNext && 'border-primary ring-2 ring-primary/25')}>
                                            <span
                                                className={cn(
                                                    'tabular flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold transition-transform duration-200 group-hover:scale-110',
                                                    'tone-cover shadow-card',
                                                    score === undefined && !isNext && 'opacity-90',
                                                )}
                                            >
                                                {score !== undefined ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : i + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="font-semibold text-fg">
                                                    <span className="sr-only">Bài {i + 1}: </span>
                                                    {unit.title}
                                                </p>
                                                <p className="mt-0.5 text-sm text-muted">{unit.goals.join(' · ')}</p>
                                                {score !== undefined && <p className="mt-1 text-xs font-medium text-success">Đã học · đúng ngay lần đầu {Math.round(score)}%</p>}
                                                {isNext && <p className="mt-1 text-xs font-semibold text-primary">Học bài này tiếp theo</p>}
                                            </div>
                                        </Card>
                                    </Link>
                                </li>
                            );
                        })}
                    </ol>
                </section>
            ))}

            <Card>
                <CardHeader icon={<Brain className="h-4 w-4" />} title="Khóa học dạy như thế nào?" description="Các nguyên tắc sư phạm được áp dụng trong từng bài." />
                <CardBody>
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {METHOD.map(({ icon: Icon, title, text }, i) => (
                            <li key={title} className="flex gap-3">
                                <span data-tone={i + 1} className="tone-cover h-fit rounded-xl p-2 shadow-card">
                                    <Icon className="h-5 w-5" aria-hidden />
                                </span>
                                <div>
                                    <p className="text-sm font-semibold">{title}</p>
                                    <p className="text-sm text-fg-2">{text}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </CardBody>
            </Card>
        </div>
    );
}
