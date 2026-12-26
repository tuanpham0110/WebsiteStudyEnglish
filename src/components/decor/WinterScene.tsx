import { useId } from 'react';
import { cn } from '@/lib/cn';
import { SantaSleighArt } from './SantaSleighArt';

// Deterministic pseudo-random positions so the scene is identical on every render.
const rand = (seed: number) => {
    const x = Math.sin(seed * 999.7) * 43758.5453;
    return x - Math.floor(x);
};
const STARS = Array.from({ length: 46 }, (_, i) => ({ x: rand(i + 1) * 600, y: rand(i + 101) * 380, r: 0.7 + rand(i + 201) * 1.6, d: rand(i + 301) * 3 }))
    // The words of the sign-in panel sit here: keep it plain.
    .filter((s) => s.x > 500 || s.y < 80);
const LIGHTS = ['#ef4444', '#fbbf24', '#22d3ee', '#a3e635', '#f472b6', '#fde68a'];

function Pine({ x, y, s, fill = '#14532d' }: { x: number; y: number; s: number; fill?: string }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M0 -60 L-18 -30 H-10 L-26 -4 H-14 L-32 22 H32 L14 -4 H26 L10 -30 H18 Z" fill={fill} />
            <path d="M0 -60 L-8 -47 Q0 -44 8 -47 Z M-10 -30 L-16 -21 Q-4 -17 6 -22 L10 -30 Z M-14 -4 L-21 6 Q-2 10 14 4 L14 -4 Z" fill="#f8fafc" opacity="0.9" />
            <rect x="-4" y="22" width="8" height="10" fill="#3f2a1d" />
        </g>
    );
}

/**
 * A lively Christmas night: aurora, moon with Santa crossing it, snowy hills, pines,
 * a lit cottage, a decorated tree, presents and a snowman. Purely decorative.
 */
export function WinterScene({ className, compact }: { className?: string; compact?: boolean }) {
    // Unique gradient ids: several scenes can be on the page (one may be hidden).
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const id = (name: string) => `${name}-${uid}`;
    return (
        <div aria-hidden className={cn('winter-scene pointer-events-none relative overflow-hidden', className)}>
            <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
                <defs>
                    <linearGradient id={id('ws-sky')} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#0b1026" />
                        <stop offset="0.45" stopColor="#1e2a78" />
                        <stop offset="0.75" stopColor="#4c2a85" />
                        <stop offset="1" stopColor="#7a2f6b" />
                    </linearGradient>
                    <linearGradient id={id('ws-aurora')} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor="#22d3ee" stopOpacity="0" />
                        <stop offset="0.3" stopColor="#34d399" stopOpacity="0.75" />
                        <stop offset="0.6" stopColor="#a78bfa" stopOpacity="0.6" />
                        <stop offset="1" stopColor="#f472b6" stopOpacity="0" />
                    </linearGradient>
                    <radialGradient id={id('ws-moon-glow')}>
                        <stop offset="0" stopColor="#fef3c7" stopOpacity="0.55" />
                        <stop offset="1" stopColor="#fef3c7" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id={id('ws-window')} r="0.8">
                        <stop offset="0" stopColor="#fde68a" />
                        <stop offset="1" stopColor="#f59e0b" />
                    </radialGradient>
                </defs>

                <rect width="600" height="800" fill={`url(#${id('ws-sky')})`} />
                <g className="aurora-shift" opacity="0.85">
                    <path d="M-60 210 C 80 120 200 260 330 170 S 560 120 680 200 L 680 260 C 560 190 440 300 320 240 S 80 210 -60 290 Z" fill={`url(#${id('ws-aurora')})`} />
                    <path d="M-60 300 C 120 230 240 340 380 270 S 600 250 680 300 L 680 330 C 560 300 430 360 300 320 S 80 300 -60 350 Z" fill={`url(#${id('ws-aurora')})`} opacity="0.55" />
                </g>
                {STARS.map((s, i) => (
                    <circle key={i} className="festive-twinkle" style={{ animationDelay: `${s.d}s` }} cx={s.x} cy={s.y} r={s.r} fill="#fff" />
                ))}

                <circle cx="535" cy="90" r="120" fill={`url(#${id('ws-moon-glow')})`} />
                <circle cx="535" cy="90" r="54" fill="#fef9c3" />
                <circle cx="518" cy="78" r="9" fill="#fde68a" opacity="0.7" />
                <circle cx="554" cy="108" r="6" fill="#fde68a" opacity="0.6" />

                <g className="santa-cross">
                    <svg x="0" y="110" width="170" height="64" overflow="visible">
                        <SantaSleighArt />
                    </svg>
                </g>

                {/* far hills and pines */}
                <path d="M0 560 Q120 500 250 540 T520 520 T600 530 V800 H0 Z" fill="#c7d2fe" />
                <Pine x={60} y={538} s={0.9} fill="#1e3a5f" />
                <Pine x={118} y={526} s={0.7} fill="#1e3a5f" />
                <Pine x={520} y={520} s={0.85} fill="#1e3a5f" />
                <Pine x={566} y={532} s={0.65} fill="#1e3a5f" />

                {/* cottage */}
                <g transform="translate(250 520)">
                    <rect x="-46" y="-34" width="92" height="56" fill="#7c2d12" />
                    <path d="M-58 -30 L0 -78 L58 -30 Z" fill="#b91c1c" />
                    <path d="M-60 -30 L0 -80 L60 -30 Q40 -38 22 -32 Q0 -40 -20 -32 Q-40 -38 -60 -30 Z" fill="#f8fafc" />
                    <rect x="22" y="-86" width="12" height="22" fill="#57534e" />
                    <rect x="20" y="-90" width="16" height="6" fill="#f8fafc" />
                    <rect className="festive-twinkle" x="-34" y="-20" width="20" height="18" rx="2" fill={`url(#${id('ws-window')})`} />
                    <rect className="festive-twinkle" style={{ animationDelay: '1.1s' }} x="14" y="-20" width="20" height="18" rx="2" fill={`url(#${id('ws-window')})`} />
                    <rect x="-8" y="-6" width="16" height="28" rx="2" fill="#3f2a1d" />
                    <circle cx="0" cy="-48" r="8" fill="#166534" />
                    <circle cx="0" cy="-48" r="4.5" fill="#7c2d12" />
                </g>

                {/* near snow */}
                <path d="M0 640 Q150 590 300 630 T600 610 V800 H0 Z" fill="#f8fafc" />
                <path d="M0 700 Q180 660 340 700 T600 690 V800 H0 Z" fill="#e0e7ff" opacity="0.7" />

                {/* snowman */}
                <g transform="translate(110 640)">
                    <circle cx="0" cy="0" r="30" fill="#ffffff" stroke="#c7d2fe" />
                    <circle cx="0" cy="-42" r="20" fill="#ffffff" stroke="#c7d2fe" />
                    <path d="M-20 -26 Q0 -18 20 -26 L22 -20 Q0 -10 -22 -20 Z" fill="#dc2626" />
                    <path d="M14 -22 l6 20 l-8 -2 z" fill="#dc2626" />
                    <rect x="-14" y="-74" width="28" height="18" rx="2" fill="#111827" />
                    <rect x="-20" y="-58" width="40" height="5" rx="2" fill="#111827" />
                    <circle cx="-6" cy="-46" r="2" fill="#111827" />
                    <circle cx="6" cy="-46" r="2" fill="#111827" />
                    <path d="M0 -42 l14 3 l-14 3 z" fill="#f97316" />
                    <circle cx="0" cy="-8" r="2.4" fill="#111827" />
                    <circle cx="0" cy="4" r="2.4" fill="#111827" />
                    <path d="M-28 -10 L-52 -28 M-46 -24 L-52 -18 M28 -10 L54 -30 M48 -26 L56 -24" stroke="#78350f" strokeWidth="3" strokeLinecap="round" />
                </g>

                {/* big decorated tree */}
                <g transform="translate(450 690)">
                    <path d="M0 -250 L-62 -160 H-38 L-86 -80 H-56 L-112 0 H112 L56 -80 H86 L38 -160 H62 Z" fill="#15803d" />
                    <path d="M0 -250 L-62 -160 H-38 L-86 -80 H-56 L-112 0 H0 Z" fill="#166534" />
                    <path d="M-44 -150 Q0 -128 46 -156 M-70 -72 Q0 -46 74 -78 M-96 -8 Q0 20 100 -12" stroke="#fbbf24" strokeWidth="3" fill="none" strokeDasharray="1 9" strokeLinecap="round" />
                    {Array.from({ length: 22 }, (_, i) => {
                        const row = i < 6 ? 0 : i < 14 ? 1 : 2;
                        const t = row === 0 ? i / 5 : row === 1 ? (i - 6) / 7 : (i - 14) / 7;
                        const half = [44, 74, 98][row];
                        const y = [-150, -70, -6][row] + Math.sin(t * Math.PI) * 18;
                        return (
                            <circle
                                key={i}
                                className="festive-twinkle"
                                style={{ animationDelay: `${(i % 7) * 0.3}s` }}
                                cx={-half + t * half * 2}
                                cy={y}
                                r="5"
                                fill={LIGHTS[i % LIGHTS.length]}
                            />
                        );
                    })}
                    <path className="star-glow" d="M0 -284 l9 19 21 3-15 14 3.6 21L0 -237 l-18.6 10L-15 -248 -30 -262l21 -3z" fill="#fbbf24" />
                    <rect x="-12" y="0" width="24" height="22" fill="#78350f" />
                    {/* presents */}
                    <g transform="translate(-92 4)">
                        <rect width="46" height="36" rx="3" fill="#dc2626" />
                        <path d="M23 0v36M0 16h46" stroke="#fde68a" strokeWidth="5" />
                        <path d="M23 0c-10-12-22-4-12 2M23 0c10-12 22-4 12 2" stroke="#fde68a" strokeWidth="3" fill="none" />
                    </g>
                    <g transform="translate(-36 12)">
                        <rect width="36" height="28" rx="3" fill="#fbbf24" />
                        <path d="M18 0v28M0 12h36" stroke="#166534" strokeWidth="4" />
                    </g>
                    <g transform="translate(20 6)">
                        <rect width="52" height="34" rx="3" fill="#0ea5e9" />
                        <path d="M26 0v34M0 15h52" stroke="#f472b6" strokeWidth="5" />
                    </g>
                </g>
            </svg>
            {/* gentle CSS snow inside the scene */}
            {/* Falls below the text of the sign-in panel. */}
            <div className={cn('absolute inset-x-0 bottom-0 overflow-hidden', compact ? 'top-0' : 'top-[48%]')}>
                {Array.from({ length: compact ? 14 : 28 }, (_, i) => (
                    <span
                        key={i}
                        className="scene-flake"
                        style={{
                            left: `${rand(i + 401) * 100}%`,
                            animationDuration: `${7 + rand(i + 501) * 7}s`,
                            animationDelay: `${-rand(i + 601) * 14}s`,
                            width: `${3 + rand(i + 701) * 4}px`,
                            height: `${3 + rand(i + 701) * 4}px`,
                        }}
                    />
                ))}
            </div>
        </div>
    );
}
