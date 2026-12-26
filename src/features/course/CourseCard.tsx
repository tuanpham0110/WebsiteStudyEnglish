import { Route } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { Progress } from '@/components/ui/feedback';
import { useCourseProgress } from './progress';

/** Total kept here so the dashboard does not download the course itself (checked by a test). */
export const COURSE_UNITS = 24;

/** Dashboard entry to the beginner course; hidden for advanced learners who never opened it. */
export function CourseCard({ beginner }: { beginner: boolean }) {
    const progress = useCourseProgress();
    if (!progress.isSuccess) return null;
    const done = progress.data.size;
    if (done >= COURSE_UNITS || (done === 0 && !beginner)) return null;
    return (
        <Card>
            <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-accent-soft p-3 text-accent-text">
                        <Route className="h-6 w-6" aria-hidden />
                    </div>
                    <div>
                        <p className="font-semibold">Lộ trình từ số 0</p>
                        <p className="text-sm text-muted">{done === 0 ? 'Chưa biết gì? Bắt đầu từ “Hello”.' : `Đã học ${done}/${COURSE_UNITS} bài`}</p>
                    </div>
                </div>
                <div className="flex-1">
                    <Progress value={done} max={COURSE_UNITS} label="Tiến độ lộ trình" />
                </div>
                <ButtonLink to="/app/course" variant={done === 0 ? 'primary' : 'outline'}>
                    {done === 0 ? 'Bắt đầu' : 'Học tiếp'}
                </ButtonLink>
            </CardBody>
        </Card>
    );
}
