import type { SVGProps } from 'react';
import { Snowflake } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { useSnow } from '@/providers/SnowProvider';

/** Turn the decorative snowfall on/off (remembered per device). */
export function SnowToggle({ className }: { className?: string }) {
    const { enabled, toggle } = useSnow();
    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={toggle}
            aria-pressed={enabled}
            aria-label={enabled ? 'Tắt hiệu ứng tuyết rơi' : 'Bật hiệu ứng tuyết rơi'}
            title={enabled ? 'Tắt tuyết rơi' : 'Bật tuyết rơi'}
            className={cn(enabled && 'text-pine', className)}
        >
            <Snowflake className="h-5 w-5" strokeWidth={1.75} />
        </Button>
    );
}

/** A thin bead garland used on header edges. Purely decorative. */
export function Garland({ className }: { className?: string }) {
    return <div aria-hidden className={cn('garland pointer-events-none', className)} />;
}

const thin = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Small line-art pine tree with a gold star. */
export function PineIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden className={cn('h-5 w-5', className)} {...props}>
            <path {...thin} className="text-pine" d="M12 5.5 7.5 11h2.5L6 16h4l-1.5 3h7L14 16h4l-4-5h2.5z" />
            <path {...thin} className="text-pine" d="M12 19v2.5" />
            <path d="m12 1.6.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.8-1.6.8.3-1.8-1.3-1.2 1.8-.3z" fill="var(--accent)" />
        </svg>
    );
}

/** Small line-art gift box. */
export function GiftIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden className={cn('h-5 w-5', className)} {...props}>
            <rect {...thin} x="4" y="9" width="16" height="11" rx="1.5" />
            <path {...thin} d="M3 9h18M12 9v11" />
            <path {...thin} stroke="var(--accent)" d="M12 9c-2.5 0-4.5-1-4.5-2.6S9.6 4 12 9Zm0 0c2.5 0 4.5-1 4.5-2.6S14.4 4 12 9Z" />
        </svg>
    );
}
