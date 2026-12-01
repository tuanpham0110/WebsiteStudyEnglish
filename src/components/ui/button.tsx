import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'pine' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'soft';
type Size = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] duration-150 select-none active:translate-y-px ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50';

const variants: Record<Variant, string> = {
    primary: 'btn-shine bg-primary text-primary-fg hover:bg-primary-hover shadow-card hover:shadow-card-hover',
    pine: 'bg-pine text-pine-fg hover:bg-pine-hover shadow-card hover:shadow-card-hover',
    secondary: 'bg-surface-2 text-fg hover:bg-surface-3',
    outline: 'border border-border-strong bg-surface text-fg hover:border-pine/50 hover:bg-surface-2',
    ghost: 'text-fg-2 hover:bg-surface-2 hover:text-fg',
    danger: 'bg-danger text-white hover:opacity-90',
    soft: 'bg-primary-soft text-primary hover:opacity-90',
};

const sizes: Record<Size, string> = {
    sm: 'h-8 px-3 text-sm',
    md: 'h-10 px-4 text-sm',
    lg: 'h-12 px-6 text-base',
    icon: 'h-10 w-10',
    'icon-sm': 'h-8 w-8',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
    return cn(base, variants[variant], sizes[size], className);
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { variant = 'primary', size = 'md', loading, className, children, disabled, type = 'button', ...props },
    ref,
) {
    return (
        <button
            ref={ref}
            type={type}
            className={buttonClass(variant, size, className)}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            {...props}
        >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {children}
        </button>
    );
});

export function ButtonLink({
    variant = 'primary',
    size = 'md',
    className,
    ...props
}: LinkProps & { variant?: Variant; size?: Size }) {
    return <Link className={buttonClass(variant, size, className)} {...props} />;
}
