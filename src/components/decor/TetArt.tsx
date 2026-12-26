import type { SVGProps } from 'react';
import { cn } from '@/lib/cn';

/** Five-petal blossom around (0,0): pink đào or yellow mai. Use inside an <svg>. */
export function Blossom({ x = 0, y = 0, s = 1, tone = 'dao', rotate = 0, className }: { x?: number; y?: number; s?: number; tone?: 'dao' | 'mai'; rotate?: number; className?: string }) {
    const [petal, edge, core] = tone === 'dao' ? ['#f9a8c4', '#ec6a99', '#fde68a'] : ['#fcd34d', '#f0a800', '#b45309'];
    return (
        <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s})`}>
            <g className={className}>
                {[0, 72, 144, 216, 288].map((a) => (
                    <path key={a} transform={`rotate(${a})`} d="M0 0C-8-4-8-14 0-15C8-14 8-4 0 0Z" fill={petal} stroke={edge} strokeWidth="0.6" />
                ))}
                <circle r="3" fill={core} />
                {[36, 108, 180, 252, 324].map((a) => (
                    <circle key={a} transform={`rotate(${a})`} cy="-5" r="0.9" fill={core} />
                ))}
            </g>
        </g>
    );
}

/** Round red silk lantern with a tassel; (0,0) is where it hangs from. */
export function Lantern({ x = 0, y = 0, s = 1, glyph = true }: { x?: number; y?: number; s?: number; glyph?: boolean }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M0 0V8" stroke="#b7791f" strokeWidth="1.5" />
            <rect x="-9" y="8" width="18" height="5" rx="2" fill="#e0a526" />
            <ellipse cy="30" rx="24" ry="18" fill="#d11f2a" />
            <path d="M0 12C-20 18-20 42 0 48M0 12C20 18 20 42 0 48M0 12V48" stroke="#8f1119" strokeWidth="1.2" fill="none" opacity="0.65" />
            <ellipse cx="-9" cy="25" rx="5" ry="8" fill="#ff8a80" opacity="0.45" />
            {glyph && <Blossom y={30} s={0.55} tone="mai" />}
            <rect x="-9" y="47" width="18" height="5" rx="2" fill="#e0a526" />
            <path d="M-5 52V66M0 52V71M5 52V66" stroke="#f2b632" strokeWidth="2" strokeLinecap="round" />
        </g>
    );
}

/** Lucky-money envelope (bao lì xì) around its top centre. */
export function Envelope({ x = 0, y = 0, s = 1, rotate = 0 }: { x?: number; y?: number; s?: number; rotate?: number }) {
    return (
        <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s})`}>
            <rect x="-13" width="26" height="38" rx="3" fill="#cf1b26" stroke="#f2b632" strokeWidth="1.2" />
            <path d="M-13 3L0 13L13 3" fill="none" stroke="#f2b632" strokeWidth="1.2" />
            <circle cy="22" r="7" fill="#f2b632" />
            <rect x="-2.2" y="19.8" width="4.4" height="4.4" fill="#cf1b26" />
        </g>
    );
}

/** Square sticky-rice cake (bánh chưng) tied with bamboo string, around its centre. */
export function BanhChung({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${s})`}>
            <rect x="-26" y="-20" width="52" height="40" rx="4" fill="#2f7d32" />
            <path d="M-26-20L26 20M26-20L-26 20" stroke="#256428" strokeWidth="1" opacity="0.7" />
            <path d="M-10-20V20M10-20V20M-26-7H26M-26 7H26" stroke="#f3e3a8" strokeWidth="2.4" />
            <rect x="-10" y="-7" width="20" height="14" fill="#d11f2a" opacity="0.92" />
            <Blossom s={0.4} tone="mai" />
        </g>
    );
}

/** A swallow (chim én, the messenger of spring) flying right with a sprig in its beak. */
export function SwallowArt({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 170 90" className={className} aria-hidden>
            <path className="swallow-wing swallow-wing-far" d="M96 48C88 30 74 14 50 6C60 22 66 36 78 50Z" fill="#334e74" />
            <path d="M50 50L8 30L34 50L4 66L52 58Z" fill="#1c3557" />
            <path d="M42 52C64 36 104 34 128 42C137 44 142 48 150 50C141 55 132 59 121 61C94 70 62 66 42 56Z" fill="#1f3d66" />
            <path d="M58 60C84 70 112 66 130 55C112 57 84 57 58 60Z" fill="#fff7ed" />
            <ellipse cx="129" cy="54" rx="9" ry="4.6" fill="#d9363e" />
            <circle cx="134" cy="47.5" r="2" fill="#fff" />
            <circle cx="134.4" cy="47.5" r="1.1" fill="#111827" />
            <path d="M144 47.5L156 51L143 53.5Z" fill="#f2a51f" />
            <path className="swallow-wing" d="M104 48C100 28 88 10 66 0C74 20 74 36 84 53Z" fill="#2c4f80" />
            <path d="M153 51Q162 56 160 68" stroke="#7c4a21" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <Blossom x={161} y={70} s={0.5} />
            <Blossom x={155} y={60} s={0.38} tone="mai" />
        </svg>
    );
}

/** Potted peach tree with blossoms, buds and lucky envelopes. */
export function PeachTree({ className }: { className?: string }) {
    const flowers: [number, number, number][] = [
        [46, 18, 0.62], [30, 26, 0.55], [62, 27, 0.6], [18, 42, 0.52], [74, 43, 0.55], [40, 38, 0.6], [55, 47, 0.5], [28, 56, 0.48], [66, 60, 0.46],
    ];
    return (
        <svg viewBox="0 0 92 116" className={className} aria-hidden>
            <path d="M46 92C44 76 48 64 45 50C44 38 46 28 46 18M45 62C36 56 26 52 18 42M46 52C56 50 68 50 74 43M45 40C38 36 32 32 30 26M46 38C52 36 58 32 62 27M45 70C54 68 62 66 66 60M45 66C38 64 32 62 28 56" stroke="#7c4a21" strokeWidth="3" fill="none" strokeLinecap="round" />
            {flowers.map(([x, y, s], i) => (
                <Blossom key={i} x={x} y={y} s={s} rotate={i * 23} className="festive-twinkle-soft" />
            ))}
            {[[24, 34], [70, 34], [52, 24], [38, 28], [60, 54]].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="2" fill="#ec6a99" />
            ))}
            <path d="M22 42V47M71 44V49" stroke="#f2b632" strokeWidth="1" />
            <Envelope x={22} y={47} s={0.34} rotate={6} />
            <Envelope x={71} y={49} s={0.34} rotate={-6} />
            <path d="M28 90H64L59 112H33Z" fill="#b91c1c" />
            <rect x="26" y="86" width="40" height="7" rx="2" fill="#dc2626" />
            <path d="M31 101H61" stroke="#f2b632" strokeWidth="2" />
        </svg>
    );
}

/** Small line-art blossom used next to text. */
export function BlossomIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="-16 -16 32 32" aria-hidden className={cn('h-5 w-5', className)} {...props}>
            <Blossom tone="dao" />
        </svg>
    );
}

/** Lucky envelope icon. */
export function EnvelopeIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="-16 -3 32 44" aria-hidden className={cn('h-5 w-5', className)} {...props}>
            <Envelope />
        </svg>
    );
}

/** A burst of sparks that opens and fades (animated by `.firework`). */
export function Firework({ x, y, r, color, delay }: { x: number; y: number; r: number; color: string; delay: number }) {
    return (
        <g transform={`translate(${x} ${y})`}>
            <g className="firework" style={{ animationDelay: `${delay}s` }}>
                {Array.from({ length: 14 }, (_, i) => {
                    const a = (i / 14) * Math.PI * 2;
                    const long = i % 2 === 0 ? 1 : 0.68;
                    const point = (k: number) => `${(Math.cos(a) * r * k * long).toFixed(1)} ${(Math.sin(a) * r * k * long).toFixed(1)}`;
                    return (
                        <g key={i}>
                            <path d={`M${point(0.35)}L${point(0.88)}`} stroke={color} strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
                            <circle cx={Math.cos(a) * r * long} cy={Math.sin(a) * r * long} r="2.6" fill="#fff7d6" />
                        </g>
                    );
                })}
            </g>
        </g>
    );
}

/** Traditional tiled-roof house with parallel sentences (câu đối) by the door. Colours come from the theme. */
export function VillageHouse({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${s})`}>
            <rect x="-44" y="-30" width="88" height="48" style={{ fill: 'var(--bd-wall)' }} />
            <path d="M-60-26Q-50-30-42-50H42Q50-30 60-26Q0-34-60-26Z" style={{ fill: 'var(--bd-roof)' }} />
            <path d="M-46-50H46" style={{ stroke: 'var(--bd-roof)' }} strokeWidth="5" strokeLinecap="round" />
            <rect x="-10" y="-14" width="20" height="32" style={{ fill: 'var(--bd-door)' }} />
            <rect className="festive-twinkle-soft" x="-36" y="-14" width="16" height="16" rx="1" style={{ fill: 'var(--bd-window)' }} />
            <rect className="festive-twinkle-soft" x="20" y="-14" width="16" height="16" rx="1" style={{ fill: 'var(--bd-window)', animationDelay: '1.2s' }} />
            <rect x="-17" y="-16" width="5" height="26" fill="#d11f2a" />
            <rect x="12" y="-16" width="5" height="26" fill="#d11f2a" />
        </g>
    );
}
