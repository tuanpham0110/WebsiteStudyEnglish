import type { HTMLAttributes, ReactNode } from 'react';
import { HeroArt } from '@/components/decor/HeroArt';
import { cn } from '@/lib/cn';

export function Card({ className, interactive, ...props }: HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
    return (
        <div
            className={cn(
                'rounded-xl border border-border bg-surface shadow-card',
                interactive && 'transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card-hover',
                className,
            )}
            {...props}
        />
    );
}

export function CardHeader({
    title,
    description,
    action,
    className,
    icon,
}: {
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    className?: string;
    icon?: ReactNode;
}) {
    return (
        <div className={cn('card-head flex items-center justify-between gap-3 rounded-t-xl px-5 py-3.5', className)}>
            <div className="flex min-w-0 items-center gap-3">
                {icon ? <div className="shrink-0 rounded-lg bg-primary p-1.5 text-primary-fg shadow-card">{icon}</div> : <span aria-hidden className="bar-fill h-7 w-1.5 shrink-0 rounded-full" />}
                <div className="min-w-0">
                    <h2 className="text-[17px] leading-snug font-bold text-fg">{title}</h2>
                    {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
                </div>
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
    return <div className={cn('p-5', className)} {...props} />;
}

/** Decorated title panel at the top of every page. Text sits on the plain side of the panel. */
export function PageHeader({
    title,
    description,
    actions,
    badges,
    className,
}: {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    badges?: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('hero-panel relative isolate mb-6 overflow-hidden rounded-2xl shadow-card-hover', className)}>
            <HeroArt />
            <div className="hero-ink relative flex min-h-32 flex-col justify-center gap-4 px-5 py-6 sm:min-h-36 sm:px-7">
                <div className="min-w-0 sm:max-w-[62%]">
                    {/* On phones the words flow around the illustration in the corner. */}
                    <span aria-hidden className="float-right h-16 w-24 sm:hidden" />
                    {badges && <div className="mb-2 flex flex-wrap gap-2">{badges}</div>}
                    <h1 className="text-[26px] leading-tight font-bold tracking-[-0.02em] sm:text-[30px]">{title}</h1>
                    {description && <p className="mt-1.5 text-sm text-hero-muted">{description}</p>}
                </div>
                {actions && <div className="flex flex-wrap items-center gap-2 sm:max-w-[62%]">{actions}</div>}
            </div>
        </div>
    );
}
