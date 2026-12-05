import { CalendarCheck, CheckCircle2 } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { useAuth } from '@/providers/AuthProvider';
import { useMistakeStats } from '@/features/mistakes/api';
import { estimateMinutes, MAX_EXERCISES, MAX_MISTAKES, MAX_WORDS, readFinished } from './plan';

/** Dashboard entry to today's lesson: what is waiting, or that it is done. */
export function DailyCta({ wordsDue }: { wordsDue: number | undefined }) {
    const { user } = useAuth();
    const mistakes = useMistakeStats();
    const finished = user ? readFinished(user.id) : false;
    const minutes = estimateMinutes({ words: Math.min(MAX_WORDS, wordsDue ?? 0), mistakes: Math.min(MAX_MISTAKES, mistakes.data?.due ?? 0), exercises: MAX_EXERCISES });
    const parts = [
        wordsDue ? `${wordsDue} từ` : null,
        mistakes.data?.due ? `${mistakes.data.due} lỗi` : null,
    ].filter(Boolean);
    return (
        <div className="flex flex-col items-start gap-1 sm:items-end">
            <ButtonLink to="/app/today" variant={finished ? 'outline' : 'primary'}>
                {finished ? <CheckCircle2 className="h-4 w-4 text-success" aria-hidden /> : <CalendarCheck className="h-4 w-4" aria-hidden />}
                {finished ? 'Đã xong bài hôm nay' : 'Bài học hôm nay'}
            </ButtonLink>
            {!finished && (
                <p className="text-xs text-muted">
                    {parts.length ? `${parts.join(' · ')} đến hạn + ngữ pháp` : 'Ngữ pháp + luyện nói'} · khoảng {minutes} phút
                </p>
            )}
        </div>
    );
}
