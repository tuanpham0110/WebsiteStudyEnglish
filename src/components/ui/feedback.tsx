import type { HTMLAttributes, ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Flower2, Info, Loader2, RefreshCw, Snowflake } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useFestive } from '@/providers/FestiveProvider';
import { Button } from './button';

type Tone = 'neutral' | 'primary' | 'pine' | 'accent' | 'success' | 'warning' | 'danger';

const toneClass: Record<Tone, string> = {
    neutral: 'bg-surface-2 text-fg-2',
    primary: 'bg-primary-soft text-primary',
    pine: 'bg-pine-soft text-pine',
    accent: 'bg-accent-soft text-accent-text',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-danger',
};

export function Badge({ tone = 'neutral', className, ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
    return (
        <span
            className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium', toneClass[tone], className)}
            {...props}
        />
    );
}

export function Progress({ value, max = 100, className, label }: { value: number; max?: number; className?: string; label: string }) {
    const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={Math.round(value)}
            className={cn('h-2 w-full overflow-hidden rounded-full bg-pine-soft', className)}
        >
            <div className="bar-glint h-full rounded-full bg-linear-to-r from-pine to-accent transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
        </div>
    );
}

export function Skeleton({ className }: { className?: string }) {
    return <div className={cn('animate-pulse rounded-lg bg-surface-3', className)} aria-hidden />;
}

export function Spinner({ className, label = 'Đang tải' }: { className?: string; label?: string }) {
    return (
        <span role="status" className={cn('inline-flex items-center gap-2 text-sm text-muted', className)}>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            <span className="sr-only">{label}</span>
        </span>
    );
}

export function FullPageSpinner() {
    return (
        <div className="flex min-h-[60dvh] items-center justify-center">
            <Spinner className="text-primary" />
        </div>
    );
}

/** Tiny seasonal mark on the corner of empty-state icons. */
function SeasonMark({ className }: { className?: string }) {
    const { season } = useFestive();
    if (season === 'none') return null;
    const Icon = season === 'tet' ? Flower2 : Snowflake;
    return <Icon className={className} strokeWidth={2} aria-hidden />;
}

export function EmptyState({
    icon,
    title,
    description,
    action,
    className,
}: {
    icon?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
            {icon && (
                <div className="relative mb-3 rounded-xl bg-primary-soft p-3 text-primary">
                    {icon}
                    <SeasonMark className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-surface p-0.5 text-accent" />
                </div>
            )}
            <h3 className="text-base font-semibold text-fg">{title}</h3>
            {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

export function ErrorState({
    title = 'Không tải được dữ liệu',
    message,
    onRetry,
    className,
}: {
    title?: string;
    message?: string;
    onRetry?: () => void;
    className?: string;
}) {
    return (
        <div role="alert" className={cn('flex flex-col items-center justify-center px-6 py-10 text-center', className)}>
            <div className="mb-3 rounded-xl bg-danger-soft p-3 text-danger">
                <AlertCircle className="h-6 w-6" aria-hidden />
            </div>
            <h3 className="text-base font-semibold text-fg">{title}</h3>
            {message && <p className="mt-1 max-w-md text-sm text-muted">{message}</p>}
            {onRetry && (
                <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
                    <RefreshCw className="h-4 w-4" aria-hidden /> Thử lại
                </Button>
            )}
        </div>
    );
}

const alertIcon: Record<Tone, ReactNode> = {
    neutral: <Info className="h-4 w-4" aria-hidden />,
    primary: <Info className="h-4 w-4" aria-hidden />,
    pine: <Info className="h-4 w-4" aria-hidden />,
    accent: <Info className="h-4 w-4" aria-hidden />,
    success: <CheckCircle2 className="h-4 w-4" aria-hidden />,
    warning: <AlertTriangle className="h-4 w-4" aria-hidden />,
    danger: <AlertCircle className="h-4 w-4" aria-hidden />,
};

export function Alert({
    tone = 'primary',
    title,
    children,
    className,
    action,
}: {
    tone?: Tone;
    title?: ReactNode;
    children?: ReactNode;
    className?: string;
    action?: ReactNode;
}) {
    return (
        <div
            role={tone === 'danger' ? 'alert' : 'status'}
            className={cn('flex gap-3 rounded-lg px-4 py-3 text-sm', toneClass[tone], className)}
        >
            <div className="mt-0.5 shrink-0">{alertIcon[tone]}</div>
            <div className="min-w-0 flex-1">
                {title && <p className="font-semibold">{title}</p>}
                {children && <div className={cn(title && 'mt-0.5', 'text-fg-2')}>{children}</div>}
            </div>
            {action && <div className="shrink-0 self-center">{action}</div>}
        </div>
    );
}
