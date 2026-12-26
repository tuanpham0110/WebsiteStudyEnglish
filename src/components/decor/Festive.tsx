import { useEffect, useId, useRef, useState, type CSSProperties, type SVGProps } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, Switch } from '@/components/ui/form';
import { cn } from '@/lib/cn';
import { SEASON_COPY, type SeasonChoice } from '@/lib/season';
import { useFestive } from '@/providers/FestiveProvider';
import { BlossomIcon, Envelope, Lantern } from './TetArt';

/* ----------------------------------------------------------------- controls */

const EFFECT_COPY = {
    christmas: {
        snow: { label: 'Tuyết rơi', description: 'Tuyết rơi nhẹ phía sau nội dung.' },
        santa: { label: 'Ông già Noel bay theo', description: 'Xe tuần lộc bay theo chuột (chạm màn hình trên điện thoại), bấm để tung pháo sáng.' },
        lights: { label: 'Đèn nháy', description: 'Dây đèn nhấp nháy dưới thanh tiêu đề.' },
    },
    tet: {
        snow: { label: 'Hoa đào, hoa mai rơi', description: 'Cánh hoa bay nhẹ phía sau nội dung.' },
        santa: { label: 'Chim én bay theo', description: 'Én báo xuân bay theo chuột (chạm màn hình trên điện thoại), bấm để bắn pháo hoa.' },
        lights: { label: 'Dây đèn lồng', description: 'Đèn lồng đỏ dưới thanh tiêu đề.' },
    },
} as const;

/** Season picker and effect switches, shared by the header menu and Settings. */
export function FestiveControls() {
    const festive = useFestive();
    const id = useId();
    const copy = festive.season === 'none' ? null : EFFECT_COPY[festive.season];
    return (
        <div className="space-y-3">
            <div>
                <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-fg">
                    Trang trí theo mùa
                </label>
                <Select id={id} value={festive.seasonChoice} onChange={(e) => festive.setSeason(e.target.value as SeasonChoice)}>
                    <option value="auto">Tự động theo ngày</option>
                    <option value="tet">{SEASON_COPY.tet.label}</option>
                    <option value="christmas">{SEASON_COPY.christmas.label}</option>
                    <option value="none">{SEASON_COPY.none.label}</option>
                </Select>
            </div>
            {copy && (['snow', 'santa', 'lights'] as const).map((effect) => <Switch key={effect} checked={festive[effect]} onChange={(v) => festive.set(effect, v)} {...copy[effect]} />)}
        </div>
    );
}

/** Small icon of the current season; nothing out of season. */
export function SeasonIcon({ className }: { className?: string }) {
    const { season } = useFestive();
    if (season === 'none') return null;
    return season === 'tet' ? <BlossomIcon className={className} /> : <PineIcon className={className} />;
}

/** One button that opens switches for every decorative effect (fits small headers). */
export function FestiveMenu({ className }: { className?: string }) {
    const festive = useFestive();
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const panelId = useId();
    const anyOn = festive.season !== 'none' && (festive.snow || festive.santa || festive.lights);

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
                aria-label="Trang trí theo mùa"
                title="Trang trí theo mùa"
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
                    aria-label="Trang trí theo mùa"
                    className="animate-fade-in absolute right-0 z-50 mt-2 w-72 rounded-xl border border-border bg-surface p-4 text-left shadow-card-hover"
                >
                    <FestiveControls />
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

/** String under a header: twinkling bulbs or little red lanterns; a static garland when turned off, a plain line out of season. */
export function SeasonLights({ className }: { className?: string }) {
    const { lights, season } = useFestive();
    if (season === 'none') return <div aria-hidden className={cn('h-px bg-border', className)} />;
    if (!lights) return <Garland className={className} />;
    if (season === 'tet') {
        return (
            <div aria-hidden data-testid="tet-lanterns" className={cn('tet-lanterns pointer-events-none relative h-[18px] overflow-hidden', className)}>
                {Array.from({ length: 70 }, (_, i) => (
                    <span key={i} className={i % 2 ? 'coin' : 'mini-lantern'} style={{ left: `${i * 34 + 12}px`, animationDelay: `${-(i % 6) * 0.5}s` }} />
                ))}
            </div>
        );
    }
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

/** Baubles (Christmas) or lanterns and lucky envelopes (Tết) hanging from the top edge, gently swinging. */
export function HangingOrnaments({ className }: { className?: string }) {
    const { season } = useFestive();
    if (season === 'none') return null;
    if (season === 'tet') {
        return (
            <div aria-hidden className={cn('pointer-events-none absolute inset-x-0 top-0 h-32 overflow-hidden', className)}>
                {ORNAMENTS.map((o, i) => (
                    <svg
                        key={i}
                        className={cn('ornament absolute top-0', o.hideSm && 'hidden sm:block')}
                        style={{ left: o.left, animationDuration: `${o.dur}s`, animationDelay: `${-i * 0.7}s` }}
                        width="52"
                        height="124"
                        viewBox="-26 0 52 124"
                    >
                        <path d={`M0 0V${o.len * 0.7}`} stroke="currentColor" strokeOpacity="0.4" />
                        {i % 2 ? <Envelope y={o.len * 0.7} s={0.85} /> : <Lantern y={o.len * 0.7} s={0.95} />}
                    </svg>
                ))}
            </div>
        );
    }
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
