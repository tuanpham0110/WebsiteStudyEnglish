import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/feedback';

export function StatCard({ label, value, hint, icon, loading }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; loading?: boolean }) {
    return (
        <Card interactive className="relative overflow-hidden p-4 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-linear-to-r before:from-primary before:to-accent">
            <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted">{label}</p>
                {icon && <span className="rounded-lg bg-accent-soft p-1.5 text-accent-text">{icon}</span>}
            </div>
            {loading ? <Skeleton className="mt-2 h-7 w-20" /> : <p className="mt-1 text-2xl font-semibold text-fg">{value}</p>}
            {hint && !loading && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
        </Card>
    );
}
