import { useFestive } from '@/providers/FestiveProvider';
import { Blossom, Firework, VillageHouse } from './TetArt';

/**
 * Page-wide Christmas background: colourful sky, aurora/candy glows, a repeating
 * pattern of candy canes, holly, stars, gifts and snowflakes (strongest at the
 * page edges), a sun/moon, and a snowy village along the bottom. Fixed behind
 * all content (z-index −20, below the snow canvas); cards stay opaque so text
 * contrast is unaffected. Colours come from CSS variables so both themes work.
 */
function Pine({ x, y, s }: { x: number; y: number; s: number }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M0 -60 L-18 -30 H-10 L-26 -4 H-14 L-32 22 H32 L14 -4 H26 L10 -30 H18 Z" style={{ fill: 'var(--bd-pine)' }} />
            <path d="M0 -60 L-8 -47 Q0 -44 8 -47 Z M-10 -30 L-16 -21 Q-4 -17 6 -22 L10 -30 Z M-14 -4 L-21 6 Q-2 10 14 4 L14 -4 Z" style={{ fill: 'var(--bd-snowcap)' }} />
        </g>
    );
}

const PINES: [number, number, number][] = [
    [40, 150, 0.9], [92, 160, 0.65], [210, 146, 1], [262, 156, 0.7], [330, 164, 0.55], [560, 160, 0.75], [610, 150, 0.95],
    [760, 158, 0.6], [880, 150, 0.85], [930, 160, 0.6], [1060, 152, 0.8], [1300, 150, 0.9], [1350, 160, 0.65], [1410, 154, 0.75],
];

/** Spring trees on the Tết hills: x, y, scale, blossom colour. */
const BLOSSOM_TREES: [number, number, number, 'dao' | 'mai'][] = [
    [70, 172, 1, 'dao'], [240, 158, 0.8, 'mai'], [520, 158, 0.9, 'dao'], [800, 150, 0.75, 'mai'], [960, 156, 1, 'dao'], [1370, 160, 0.95, 'dao'],
];
const CROWN: [number, number][] = [[0, -62], [-16, -52], [16, -53], [-26, -38], [26, -40], [-8, -42], [9, -39], [-17, -26], [18, -27]];

/** Village hills in spring: peach and apricot trees, tiled roofs, and fireworks at night. */
function TetBackdrop() {
    return (
        <>
            <svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMin slice" className="tet-fireworks absolute inset-x-0 top-16 h-[46vh] w-full">
                <Firework x={150} y={150} r={70} color="#ffd257" delay={0.4} />
                <Firework x={1290} y={120} r={82} color="#ff8fb3" delay={1.8} />
                <Firework x={1080} y={250} r={48} color="#8ee6c4" delay={3} />
                <Firework x={360} y={280} r={44} color="#ffb067" delay={2.5} />
            </svg>
            <svg viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-[clamp(110px,22vh,230px)] w-full">
                <path d="M0 150 Q180 96 380 136 T760 122 T1120 132 T1440 118 V240 H0 Z" style={{ fill: 'var(--bd-hill-back)' }} />
                {BLOSSOM_TREES.map(([x, y, s, tone], i) => (
                    <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
                        <path d="M0 20C-3 0 3-14 0-34M0-12C-10-20-18-26-24-38M0-8C10-18 18-26 24-40" style={{ stroke: 'var(--bd-pine)' }} strokeWidth="4" fill="none" strokeLinecap="round" />
                        {CROWN.map(([bx, by], k) => (
                            <Blossom key={k} x={bx} y={by} s={0.72} rotate={k * 31} tone={tone} />
                        ))}
                    </g>
                ))}
                <VillageHouse x={1190} y={150} s={0.95} />
                <VillageHouse x={378} y={152} s={0.75} />
                <path d="M0 196 Q240 160 520 188 T1040 180 T1440 172 V240 H0 Z" style={{ fill: 'var(--bd-hill-front)' }} />
            </svg>
        </>
    );
}

export function FestiveBackdrop() {
    const { season } = useFestive();
    if (season === 'none') return null;
    if (season === 'tet') {
        return (
            <div aria-hidden data-testid="festive-backdrop" className="pointer-events-none fixed inset-0 -z-20 overflow-hidden">
                <div className="backdrop-sky absolute inset-0" />
                <div className="backdrop-glow absolute inset-0" />
                <div className="backdrop-pattern absolute inset-0" />
                <TetBackdrop />
            </div>
        );
    }
    return (
        <div aria-hidden data-testid="festive-backdrop" className="pointer-events-none fixed inset-0 -z-20 overflow-hidden">
            <div className="backdrop-sky absolute inset-0" />
            <div className="backdrop-glow absolute inset-0" />
            <div className="backdrop-pattern absolute inset-0" />
            <div className="backdrop-orb absolute" />
            <svg viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-[clamp(110px,22vh,230px)] w-full">
                <path d="M0 150 Q180 96 380 136 T760 122 T1120 132 T1440 118 V240 H0 Z" style={{ fill: 'var(--bd-hill-back)' }} />
                {PINES.map(([x, y, s], i) => (
                    <Pine key={i} x={x} y={y} s={s} />
                ))}
                <g transform="translate(1190 150)">
                    <rect x="-38" y="-28" width="76" height="46" style={{ fill: 'var(--bd-wall)' }} />
                    <path d="M-50 -24 L0 -66 L50 -24 Q34 -31 18 -26 Q0 -33 -16 -26 Q-34 -31 -50 -24 Z" style={{ fill: 'var(--bd-roof)' }} />
                    <path d="M-52 -24 L0 -68 L52 -24 Q36 -30 18 -25 Q0 -31 -16 -25 Q-36 -30 -52 -24 Z" style={{ fill: 'var(--bd-snowcap)' }} opacity="0.85" />
                    <rect className="festive-twinkle" x="-28" y="-16" width="16" height="14" rx="2" style={{ fill: 'var(--bd-window)' }} />
                    <rect className="festive-twinkle" x="12" y="-16" width="16" height="14" rx="2" style={{ fill: 'var(--bd-window)', animationDelay: '1.2s' }} />
                    <rect x="-7" y="-4" width="14" height="22" rx="2" style={{ fill: 'var(--bd-door)' }} />
                </g>
                <path d="M0 196 Q240 160 520 188 T1040 180 T1440 172 V240 H0 Z" style={{ fill: 'var(--bd-hill-front)' }} />
            </svg>
        </div>
    );
}
