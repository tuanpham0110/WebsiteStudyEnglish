import { useEffect, useRef } from 'react';
import { useFestive } from '@/providers/FestiveProvider';

type Flake = { x: number; y: number; r: number; vy: number; phase: number; sway: number; alpha: number; crystal: boolean; spin: number };

/** One blossom petal, turned by `spin` and foreshortened by `phase` as it tumbles. */
function drawPetal(ctx: CanvasRenderingContext2D, f: Flake) {
    const size = 3.2 + f.r * 1.7;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.spin);
    ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(f.phase)));
    ctx.fillStyle = f.crystal ? `rgb(250 190 40 / ${f.alpha})` : `rgb(244 130 170 / ${f.alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, size);
    ctx.bezierCurveTo(-size * 1.1, size * 0.2, -size * 0.7, -size, 0, -size * 0.7);
    ctx.bezierCurveTo(size * 0.7, -size, size * 1.1, size * 0.2, 0, size);
    ctx.fill();
    ctx.restore();
}

/**
 * Light snowfall (Christmas) or peach and apricot petals (Tết) on a fixed canvas painted
 * *behind* the page (z-index −1): flakes show
 * on the page background between cards, never over text. Pauses while the tab is
 * hidden, caps device-pixel ratio and flake count to stay cheap on phones.
 */
export function SeasonFall() {
    const { snow, season } = useFestive();
    const enabled = snow && season !== 'none';
    const petals = season === 'tet';
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!enabled) return;
        const canvas = ref.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const dpr = Math.min(2, window.devicePixelRatio || 1);
        let width = 0;
        let height = 0;
        let flakes: Flake[] = [];
        let frame = 0;
        let last = performance.now();

        const spawn = (anywhere: boolean): Flake => ({
            x: Math.random() * width,
            y: anywhere ? Math.random() * height : -6,
            r: 0.8 + Math.random() * 2,
            vy: 0.25 + Math.random() * 0.55,
            phase: Math.random() * Math.PI * 2,
            sway: 0.2 + Math.random() * 0.5,
            alpha: 0.35 + Math.random() * 0.45,
            crystal: Math.random() < 0.28,
            spin: Math.random() * Math.PI,
        });

        const resize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const target = Math.round(Math.min(70, Math.max(18, (width * height) / (petals ? 34_000 : 24_000))));
            while (flakes.length < target) flakes.push(spawn(true));
            flakes = flakes.slice(0, target);
        };

        const color = () => getComputedStyle(document.documentElement).getPropertyValue('--snow').trim() || '148 163 184';
        let rgb = color();
        const themeObserver = new MutationObserver(() => {
            rgb = color();
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

        const tick = (now: number) => {
            const dt = Math.min(50, now - last) / 16.67;
            last = now;
            ctx.clearRect(0, 0, width, height);
            for (const f of flakes) {
                f.y += f.vy * dt;
                f.phase += 0.012 * dt;
                f.x += Math.sin(f.phase) * f.sway * 0.4 * dt;
                if (f.y > height + 6) Object.assign(f, spawn(false));
                if (petals) {
                    f.spin += 0.014 * f.sway * dt;
                    f.x += 0.18 * dt; // a light breeze
                    if (f.x > width + 10) f.x = -10;
                    drawPetal(ctx, f);
                } else if (f.crystal) {
                    // Six-armed snow crystal, slowly turning.
                    f.spin += 0.006 * dt;
                    const arm = f.r * 2.6;
                    ctx.strokeStyle = `rgb(${rgb} / ${f.alpha})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    for (let k = 0; k < 6; k++) {
                        const a = f.spin + (k * Math.PI) / 3;
                        ctx.moveTo(f.x, f.y);
                        ctx.lineTo(f.x + Math.cos(a) * arm, f.y + Math.sin(a) * arm);
                        const bx = f.x + Math.cos(a) * arm * 0.55;
                        const by = f.y + Math.sin(a) * arm * 0.55;
                        for (const side of [0.7, -0.7]) {
                            ctx.moveTo(bx, by);
                            ctx.lineTo(bx + Math.cos(a + side) * arm * 0.3, by + Math.sin(a + side) * arm * 0.3);
                        }
                    }
                    ctx.stroke();
                } else {
                    ctx.fillStyle = `rgb(${rgb} / ${f.alpha})`;
                    ctx.beginPath();
                    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            frame = requestAnimationFrame(tick);
        };

        const onVisibility = () => {
            cancelAnimationFrame(frame);
            if (document.visibilityState === 'visible') {
                last = performance.now();
                frame = requestAnimationFrame(tick);
            }
        };

        resize();
        frame = requestAnimationFrame(tick);
        window.addEventListener('resize', resize);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', resize);
            document.removeEventListener('visibilitychange', onVisibility);
            themeObserver.disconnect();
        };
    }, [enabled, petals]);

    if (!enabled) return null;
    return <canvas ref={ref} aria-hidden data-testid={petals ? 'petalfall' : 'snowfall'} className="season-fall pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
