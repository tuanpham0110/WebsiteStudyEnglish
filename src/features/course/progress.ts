// Kept apart from the course content so the dashboard stays small.
import { useQuery } from '@tanstack/react-query';
import { db, unwrap } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

/** Finished units with their best first-try score. */
export function useCourseProgress() {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['course-progress', user?.id],
        enabled: Boolean(user),
        staleTime: 5 * 60_000,
        queryFn: async () => {
            const rows = unwrap(
                await db().from('learning_progress').select('ref_id, score').eq('user_id', user!.id).eq('completed', true).like('ref_id', 'course-%').order('occurred_at', { ascending: false }).limit(1000),
            ) as { ref_id: string; score: number | null }[];
            const best = new Map<string, number>();
            for (const r of rows) best.set(r.ref_id, Math.max(best.get(r.ref_id) ?? 0, Number(r.score ?? 0)));
            return best;
        },
    });
}
