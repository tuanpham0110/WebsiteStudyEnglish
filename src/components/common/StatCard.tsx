import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/feedback';

export function StatCard({ label, value, hint, icon, loading }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; loading?: boolean }) {
    return (
        <Card interactive className="stat-card tone-wash relative overflow-hidden p-3 sm:p-4">
            <span aria-hidden className="tone-cover absolute -right-6 -bottom-8 h-20 w-20 rounded-full opacity-15" />
            <div className="relative flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-fg-2 sm:text-sm">{label}</p>
                {icon && <span className="tone-cover shrink-0 rounded-xl p-2 shadow-card">{icon}</span>}
            </div>
            {loading ? <Skeleton className="mt-2 h-7 w-12 sm:w-20" /> : <p className="tabular relative mt-1 text-lg font-bold text-fg sm:text-2xl">{value}</p>}
            {hint && !loading && <p className="relative mt-0.5 text-xs text-fg-2">{hint}</p>}
        </Card>
    );
}
