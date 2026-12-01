import { useEffect, useId, useRef, useState, type CSSProperties, type SVGProps } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/form';
import { cn } from '@/lib/cn';
import { useFestive } from '@/providers/FestiveProvider';

/* ----------------------------------------------------------------- controls */

/** One button that opens switches for every decorative effect (fits small headers). */
export function FestiveMenu({ className }: { className?: string }) {
    const festive = useFestive();
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const panelId = useId();
    const anyOn = festive.snow || festive.santa || festive.lights;

    useEffect(() => {
        if (!open) return;
        const onDown = (e: PointerEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('pointerdown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <div ref={ref} className={cn('relative', className)}>
            <Button
                variant="ghost"
                size="icon"
                aria-label="Hiệu ứng Giáng sinh"
                title="Hiệu ứng Giáng sinh"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((v) => !v)}
                className={cn(anyOn && 'text-accent-text')}
            >
                <Sparkles className={cn('h-5 w-5', anyOn && 'festive-twinkle')} strokeWidth={1.75} />
            </Button>
            {open && (
                <div
                    id={panelId}
                    role="group"
                    aria-label="Hiệu ứng Giáng sinh"
                    className="animate-fade-in absolute right-0 z-50 mt-2 w-72 rounded-xl border border-border bg-surface p-4 text-left shadow-card-hover"
                >
                    <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                        <PineIcon className="h-5 w-5" /> Hiệu ứng Giáng sinh
                    </p>
                    <div className="space-y-3">
                        <Switch checked={festive.snow} onChange={(v) => festive.set('snow', v)} label="Tuyết rơi" description="Tuyết rơi nhẹ phía sau nội dung." />
                        <Switch
                            checked={festive.santa}
                            onChange={(v) => festive.set('santa', v)}
                            label="Ông già Noel bay theo"
                            description="Xe tuần lộc bay theo chuột (chạm màn hình trên điện thoại), bấm để tung pháo sáng."
                        />
                        <Switch checked={festive.lights} onChange={(v) => festive.set('lights', v)} label="Đèn nháy" description="Dây đèn nhấp nháy dưới thanh tiêu đề." />
                    </div>
                    <p className="mt-3 text-xs text-muted">Lưu trên thiết bị này. Các hiệu ứng không chặn thao tác bấm.</p>
                </div>
            )}
        </div>
    );
}

/* -------------------------------------------------------------- decorations */

/** A thin bead garland used on header edges. Purely decorative. */
export function Garland({ className }: { className?: string }) {
    return <div aria-hidden className={cn('garland pointer-events-none', className)} />;
}

const BULB_COLORS = ['#ef4444', '#fbbf24', '#22c55e', '#f8fafc', '#f97316', '#16a34a'];

/** Twinkling string lights under a header; falls back to the static garland when turned off. */
export function ChristmasLights({ className }: { className?: string }) {
    const { lights } = useFestive();
    if (!lights) return <Garland className={className} />;
    return (
        <div aria-hidden data-testid="christmas-lights" className={cn('christmas-lights pointer-events-none relative h-[14px] overflow-hidden', className)}>
            {Array.from({ length: 90 }, (_, i) => (
                <span
                    key={i}
                    className="bulb"
                    style={
                        {
                            left: `${i * 26 + 8}px`,
                            top: i % 2 ? '4px' : '2px',
                            '--bulb': BULB_COLORS[i % BULB_COLORS.length],
                            animationDelay: `${(i % 5) * 0.45}s`,
                        } as CSSProperties
                    }
                />
            ))}
        </div>
    );
}

const ORNAMENTS = [
    { left: '6%', len: 46, r: 11, color: '#b91c1c', dur: 4.2 },
    { left: '17%', len: 24, r: 8, color: '#d97706', dur: 3.6 },
    { left: '28%', len: 62, r: 10, color: '#166534', dur: 4.8, hideSm: true },
    { left: '71%', len: 30, r: 9, color: '#d97706', dur: 3.9, hideSm: true },
    { left: '83%', len: 54, r: 12, color: '#b91c1c', dur: 4.4 },
    { left: '94%', len: 26, r: 8, color: '#166534', dur: 3.4 },
];

/** Baubles hanging from the top edge, gently swinging. */
export function HangingOrnaments({ className }: { className?: string }) {
    return (
        <div aria-hidden className={cn('pointer-events-none absolute inset-x-0 top-0 h-28 overflow-hidden', className)}>
            {ORNAMENTS.map((o, i) => (
                <svg
                    key={i}
                    className={cn('ornament absolute top-0', o.hideSm && 'hidden sm:block')}
                    style={{ left: o.left, animationDuration: `${o.dur}s`, animationDelay: `${-i * 0.7}s` }}
                    width={o.r * 2 + 4}
                    height={o.len + o.r * 2 + 8}
                    viewBox={`0 0 ${o.r * 2 + 4} ${o.len + o.r * 2 + 8}`}
                >
                    <line x1={o.r + 2} y1="0" x2={o.r + 2} y2={o.len} stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
                    <rect x={o.r - 1.5} y={o.len - 1} width="7" height="5" rx="1" fill="#a16207" />
                    <circle cx={o.r + 2} cy={o.len + o.r + 4} r={o.r} fill={o.color} />
                    <path
                        d={`M${o.r + 2 - o.r * 0.95} ${o.len + o.r + 4} q${o.r * 0.95} ${o.r * 0.5} ${o.r * 1.9} 0`}
                        stroke="#fde68a"
                        strokeOpacity="0.8"
                        strokeWidth="1.2"
                        fill="none"
                    />
                    <ellipse cx={o.r + 2 - o.r * 0.35} cy={o.len + o.r + 4 - o.r * 0.4} rx={o.r * 0.28} ry={o.r * 0.18} fill="#ffffff" opacity="0.55" />
                </svg>
            ))}
        </div>
    );
}

const STARS = [
    { left: '4%', top: '22%', s: 10, d: 0 },
    { left: '46%', top: '12%', s: 8, d: 0.8 },
    { left: '38%', top: '78%', s: 9, d: 1.6 },
    { left: '92%', top: '64%', s: 12, d: 0.4 },
    { left: '60%', top: '90%', s: 7, d: 2.1 },
    { left: '12%', top: '86%', s: 8, d: 1.2 },
];

/** Gold four-point stars twinkling in a section background. */
export function TwinkleStars({ className }: { className?: string }) {
    return (
        <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
            {STARS.map((s, i) => (
                <svg
                    key={i}
                    className="festive-twinkle absolute text-accent"
                    style={{ left: s.left, top: s.top, width: s.s * 2, height: s.s * 2, animationDelay: `${s.d}s` }}
                    viewBox="0 0 20 20"
                >
                    <path d="M10 0 Q10.8 9.2 20 10 Q10.8 10.8 10 20 Q9.2 10.8 0 10 Q9.2 9.2 10 0Z" fill="currentColor" />
                </svg>
            ))}
        </div>
    );
}

/** Decorated tree with twinkling baubles and a glowing star. */
export function ChristmasTree({ className }: { className?: string }) {
    const baubles = [
        { cx: 40, cy: 40, c: '#ef4444' },
        { cx: 53, cy: 52, c: '#fbbf24' },
        { cx: 31, cy: 60, c: '#f8fafc' },
        { cx: 47, cy: 70, c: '#ef4444' },
        { cx: 60, cy: 80, c: '#fbbf24' },
        { cx: 24, cy: 82, c: '#ef4444' },
        { cx: 38, cy: 90, c: '#f8fafc' },
    ];
    return (
        <svg viewBox="0 0 84 112" className={className} aria-hidden>
            <path d="M42 14 L18 48 H30 L12 74 H26 L6 100 H78 L58 74 H72 L54 48 H66 Z" fill="#166534" />
            <path d="M42 14 L30 31 M42 14 L54 31" stroke="#14532d" strokeWidth="2" />
            <path d="M22 66 Q42 74 62 62 M16 90 Q42 100 70 86" stroke="#fbbf24" strokeWidth="1.6" fill="none" strokeDasharray="3 4" />
            {baubles.map((b, i) => (
                <circle key={i} className="festive-twinkle" style={{ animationDelay: `${i * 0.35}s` }} cx={b.cx} cy={b.cy} r="3.4" fill={b.c} />
            ))}
            <rect x="36" y="100" width="12" height="9" rx="1.5" fill="#92400e" />
            <path className="star-glow" d="M42 2 l3.2 6.6 7.2 1-5.2 5 1.2 7.2-6.4-3.4-6.4 3.4 1.2-7.2-5.2-5 7.2-1z" fill="#fbbf24" />
        </svg>
    );
}

/* ------------------------------------------------------------- small icons */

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
