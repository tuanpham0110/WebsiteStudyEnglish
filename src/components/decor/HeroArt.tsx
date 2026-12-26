import { cn } from '@/lib/cn';
import { useFestive } from '@/providers/FestiveProvider';
import { BlossomBranch, BronzeDrum, Blossom, Lantern, ScrollCloud, VillageHouse } from './TetArt';

/** Petals drifting inside a hero panel, near its art and away from the text. */
const DRIFT = [
    { left: '72%', size: 11, dur: 9, delay: 0 },
    { left: '76%', size: 8, dur: 12, delay: -4 },
    { left: '82%', size: 12, dur: 10, delay: -7 },
    { left: '88%', size: 9, dur: 13, delay: -2 },
    { left: '95%', size: 10, dur: 11, delay: -9 },
];

/** Snow crystal in line art for the winter hero. */
function Crystal({ className }: { className?: string }) {
    return (
        <svg viewBox="-50 -50 100 100" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            {[0, 60, 120, 180, 240, 300].map((a) => (
                <path key={a} transform={`rotate(${a})`} d="M0 0V-46M0-34L-9-43M0-34L9-43M0-20L-11-29M0-20L11-29M0-9L-6-14M0-9L6-14" />
            ))}
        </svg>
    );
}

/**
 * Art for the right-hand side of a hero panel. It fades out before the text column, so words
 * always sit on the plain part of the panel. `size` picks how much of it is drawn.
 */
export function HeroArt({ size = 'page' }: { size?: 'page' | 'landing' }) {
    const { season, snow, lights } = useFestive();
    const landing = size === 'landing';
    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
            <div className={cn('hero-art absolute inset-y-0 right-0', 'hidden', landing ? 'lg:block lg:w-[62%]' : 'sm:block sm:w-1/2')}>
                {season === 'christmas' ? (
                    <Crystal className="drum-turn absolute top-1/2 -right-10 h-52 w-52 -translate-y-1/2 text-[color:var(--hero-line)] opacity-40" />
                ) : (
                    <BronzeDrum className={cn('drum-turn absolute text-[color:var(--hero-line)] opacity-30', landing ? 'top-1/2 right-[4%] h-[34rem] w-[34rem] -mt-[17rem]' : 'top-1/2 -right-16 -mt-36 h-72 w-72')} />
                )}
            </div>
            {season === 'christmas' && !landing && <Crystal className="absolute -top-5 -right-5 h-24 w-24 text-[color:var(--hero-line)] opacity-40 sm:hidden" />}
            {season === 'tet' && (
                <>
                    <BlossomBranch className={cn('absolute top-0 right-0', landing ? 'w-52 sm:w-80 lg:w-[30rem]' : 'w-28 sm:w-56')} />
                    {!landing && <ScrollCloud className="absolute right-[24%] bottom-3 hidden w-24 text-[color:var(--hero-line)] opacity-40 md:block" />}
                    {lights && !landing && (
                        <svg className="ornament absolute top-0 right-[30%] hidden h-24 w-11 lg:block" viewBox="-26 0 52 116" style={{ animationDuration: '4.4s' }}>
                            <path d="M0 0V34" stroke="var(--hero-line)" strokeOpacity="0.7" />
                            <Lantern y={34} />
                        </svg>
                    )}
                </>
            )}
            {season !== 'none' && snow && (
                <div className={landing ? 'hidden lg:block' : 'hidden sm:block'}>
                    {DRIFT.map((p) => (
                        <span
                            key={p.left}
                            className={season === 'tet' ? 'hero-petal' : 'hero-flake'}
                            style={{ left: p.left, width: p.size, height: p.size, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

const TREES: [number, number, number, 'dao' | 'mai'][] = [
    [120, 116, 0.95, 'dao'], [330, 104, 0.75, 'mai'], [560, 110, 0.9, 'dao'], [860, 100, 0.8, 'mai'], [1050, 108, 1, 'dao'], [1330, 112, 0.9, 'dao'],
];
const CROWN: [number, number][] = [[0, -62], [-16, -52], [16, -53], [-26, -38], [26, -40], [-8, -42], [9, -39], [-17, -26], [18, -27]];
const PINES: [number, number, number][] = [[90, 116, 0.8], [140, 122, 0.55], [340, 108, 0.75], [620, 112, 0.8], [900, 108, 0.7], [1090, 116, 0.8], [1360, 112, 0.75]];

/** Village at the very end of a page, in the flow: it has its own space and never runs under text. */
export function SeasonFooterScene({ className }: { className?: string }) {
    const { season } = useFestive();
    if (season === 'none') return null;
    return (
        <svg viewBox="0 0 1440 190" preserveAspectRatio="xMidYMax slice" className={cn('pointer-events-none block h-24 w-full sm:h-36', className)} aria-hidden data-testid="season-scene">
            <path d="M0 110 Q180 62 380 100 T760 88 T1120 98 T1440 84 V190 H0 Z" style={{ fill: 'var(--bd-hill-back)' }} />
            {season === 'tet'
                ? TREES.map(([x, y, s, tone]) => (
                      <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
                          <path d="M0 20C-3 0 3-14 0-34M0-12C-10-20-18-26-24-38M0-8C10-18 18-26 24-40" style={{ stroke: 'var(--bd-pine)' }} strokeWidth="4" fill="none" strokeLinecap="round" />
                          {CROWN.map(([bx, by], k) => (
                              <Blossom key={k} x={bx} y={by} s={0.72} rotate={k * 31} tone={tone} />
                          ))}
                      </g>
                  ))
                : PINES.map(([x, y, s]) => (
                      <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
                          <path d="M0 -60 L-18 -30 H-10 L-26 -4 H-14 L-32 22 H32 L14 -4 H26 L10 -30 H18 Z" style={{ fill: 'var(--bd-pine)' }} />
                          <path d="M0 -60 L-8 -47 Q0 -44 8 -47 Z M-10 -30 L-16 -21 Q-4 -17 6 -22 L10 -30 Z" style={{ fill: 'var(--bd-snowcap)' }} />
                      </g>
                  ))}
            <VillageHouse x={1200} y={106} s={0.85} />
            <VillageHouse x={232} y={104} s={0.65} />
            <path d="M0 146 Q240 112 520 138 T1040 130 T1440 124 V190 H0 Z" style={{ fill: 'var(--bd-hill-front)' }} />
        </svg>
    );
}
