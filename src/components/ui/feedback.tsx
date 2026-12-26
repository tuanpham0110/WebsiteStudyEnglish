import type { HTMLAttributes, ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useFeature } from '@/components/decor/feature';
import { FeatureArt } from '@/components/decor/FeatureArt';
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
            className={cn('h-2.5 w-full overflow-hidden rounded-full bg-primary-soft', className)}
        >
            <div className="bar-glint bar-fill h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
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

/** Friendly empty screen with the illustration of the section it is in. */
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
    const feature = useFeature();
    return (
        <div className={cn('flex flex-col items-center justify-center px-6 py-10 text-center', className)}>
            <div data-feature={feature} className="art-disc relative mb-4 flex h-28 w-28 items-center justify-center rounded-full shadow-card-hover">
                <FeatureArt feature={feature} className="w-24" />
                {icon && <span className="absolute -right-1 -bottom-1 rounded-full bg-surface p-2 text-primary shadow-card-hover [&_svg]:h-5 [&_svg]:w-5">{icon}</span>}
            </div>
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
