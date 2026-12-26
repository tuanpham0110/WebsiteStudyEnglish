import { useFestive } from '@/providers/FestiveProvider';

/**
 * Page background: a plain colour wash with two soft glows. Deliberately free of shapes, because
 * text sits directly on it; drawings live in hero panels and in the scene at the end of a page.
 */
export function FestiveBackdrop() {
    const { season } = useFestive();
    if (season === 'none') return null;
    return (
        <div aria-hidden data-testid="festive-backdrop" className="pointer-events-none fixed inset-0 -z-20 overflow-hidden">
            <div className="backdrop-sky absolute inset-0" />
            <div className="backdrop-glow absolute inset-0" />
        </div>
    );
}
