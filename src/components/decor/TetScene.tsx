import { useId } from 'react';
import { cn } from '@/lib/cn';
import { BanhChung, Blossom, Envelope, Firework, Lantern, SwallowArt, VillageHouse } from './TetArt';

// Deterministic pseudo-random positions so the scene is identical on every render.
const rand = (seed: number) => {
    const x = Math.sin(seed * 999.7) * 43758.5453;
    return x - Math.floor(x);
};
const STARS = Array.from({ length: 40 }, (_, i) => ({ x: rand(i + 1) * 600, y: rand(i + 101) * 420, r: 0.6 + rand(i + 201) * 1.4, d: rand(i + 301) * 3 }))
    // The words of the sign-in panel sit here: keep it plain.
    .filter((s) => s.x > 500 || s.y < 80);
const FLOWERS = Array.from({ length: 30 }, (_, i) => {
    const a = rand(i + 11) * Math.PI * 2;
    const k = Math.sqrt(rand(i + 41));
    return { x: Math.cos(a) * 92 * k, y: -170 + Math.sin(a) * 74 * k, s: 0.75 + rand(i + 71) * 0.5, r: rand(i + 91) * 72 };
});

/**
 * New Year's Eve in a village: fireworks over the hills, tiled-roof houses, a blossoming
 * peach tree, bánh chưng and lucky envelopes. Purely decorative.
 */
export function TetScene({ className, compact }: { className?: string; compact?: boolean }) {
    // Unique gradient ids: several scenes can be on the page (one may be hidden).
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const id = (name: string) => `${name}-${uid}`;
    return (
        <div aria-hidden className={cn('tet-scene pointer-events-none relative overflow-hidden', className)}>
            <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
                <defs>
                    <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#1d0b1c" />
                        <stop offset="0.42" stopColor="#5a1029" />
                        <stop offset="0.7" stopColor="#a8232c" />
                        <stop offset="1" stopColor="#ee8a3c" />
                    </linearGradient>
                    <radialGradient id={id('glow')}>
                        <stop offset="0" stopColor="#ffd98a" stopOpacity="0.55" />
                        <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
                    </radialGradient>
                </defs>
                <rect width="600" height="800" fill={`url(#${id('sky')})`} />
                {STARS.map((s, i) => (
                    <circle key={i} className="festive-twinkle" style={{ animationDelay: `${s.d}s` }} cx={s.x} cy={s.y} r={s.r} fill="#fff3d6" />
                ))}
                <Firework x={470} y={470} r={66} color="#ffd257" delay={0} />
                <Firework x={556} y={330} r={44} color="#ff8fb3" delay={1.3} />
                <Firework x={330} y={480} r={46} color="#8ee6c4" delay={2.4} />
                <Firework x={90} y={490} r={52} color="#ffb067" delay={3.1} />

                <g className="swallow-cross">
                    <svg x="0" y="455" width="96" height="51" overflow="visible">
                        <SwallowArt />
                    </svg>
                    <svg x="-84" y="488" width="66" height="35" overflow="visible">
                        <SwallowArt />
                    </svg>
                </g>

                {/* hills, terraces and houses */}
                <path d="M0 590Q110 500 230 566T450 540T600 570V800H0Z" fill="#6d1730" />
                <path d="M0 630Q160 580 320 618T600 600V800H0Z" fill="#4d3a1c" />
                <circle cx="300" cy="610" r="130" fill={`url(#${id('glow')})`} />
                <g className="tet-night">
                    <VillageHouse x={196} y={622} s={0.9} />
                    <VillageHouse x={330} y={632} s={1.15} />
                </g>
                <path d="M0 672Q180 636 330 664T600 650V800H0Z" fill="#35551f" />
                <path d="M0 722Q200 690 360 716T600 706V800H0Z" fill="#27431a" />

                {/* peach tree */}
                <g transform="translate(486 716)">
                    <path d="M0 0C-6-40 6-66-4-104C-10-134 0-170 4-214M-4-92C-34-112-58-140-74-186M-2-112C28-128 60-140 80-180M0-150C-22-168-34-196-40-232M2-160C24-178 42-198 48-230" stroke="#5b3115" strokeWidth="10" fill="none" strokeLinecap="round" />
                    {FLOWERS.map((f, i) => (
                        <Blossom key={i} x={f.x} y={f.y} s={f.s} rotate={f.r} />
                    ))}
                    {[[-62, -132], [58, -128], [-8, -108]].map(([x, y], i) => (
                        <g key={i}>
                            <path d={`M${x} ${y - 12}V${y}`} stroke="#f2b632" strokeWidth="1.4" />
                            <Envelope x={x} y={y} s={0.75} rotate={i * 7 - 7} />
                        </g>
                    ))}
                    <path d="M-34-4H34L26 36H-26Z" fill="#b91c1c" />
                    <rect x="-38" y="-10" width="76" height="11" rx="3" fill="#dc2626" />
                    <path d="M-29 16H29" stroke="#f2b632" strokeWidth="3" />
                </g>

                {/* bánh chưng and envelopes on a mat */}
                <ellipse cx="130" cy="748" rx="108" ry="16" fill="#a47a36" />
                <BanhChung x={96} y={724} />
                <BanhChung x={158} y={726} />
                <BanhChung x={127} y={690} />
                <Envelope x={208} y={712} s={0.9} rotate={16} />

                {/* lanterns: right side only, the left holds the text */}
                {!compact && (
                    <>
                        <path d="M600 40Q540 92 470 0" stroke="#e0a526" strokeWidth="2" fill="none" />
                        <Lantern x={560} y={62} s={1.2} />
                    </>
                )}
            </svg>
            {/* Falls below the text of the sign-in panel. */}
            <div className={cn('absolute inset-x-0 bottom-0 overflow-hidden', compact ? 'top-0' : 'top-[48%]')}>
                {Array.from({ length: compact ? 10 : 20 }, (_, i) => (
                    <span
                        key={i}
                        className="scene-flake scene-petal"
                        style={{
                            left: `${rand(i + 401) * 100}%`,
                            animationDuration: `${8 + rand(i + 501) * 8}s`,
                            animationDelay: `${-rand(i + 601) * 16}s`,
                            width: `${6 + rand(i + 701) * 5}px`,
                            height: `${5 + rand(i + 701) * 4}px`,
                            background: i % 3 === 0 ? '#fcd34d' : '#f9a8c4',
                        }}
                    />
                ))}
            </div>
        </div>
    );
}
