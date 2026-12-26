import { useEffect, useRef } from 'react';
import { useFestive } from '@/providers/FestiveProvider';
import { SantaSleighArt } from './SantaSleighArt';
import { SwallowArt } from './TetArt';

type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; star: boolean };

const COMPANIONS = {
    christmas: {
        Art: SantaSleighArt,
        size: { small: { w: 120, h: 45 }, large: { w: 180, h: 68 } },
        sparks: ['#fbbf24', '#fde68a', '#ffffff', '#f59e0b'],
        burst: { count: 16, speed: 1.6, colors: ['#ffffff', '#fbbf24', '#ef4444', '#22c55e', '#bae6fd'] },
    },
    tet: {
        Art: SwallowArt,
        size: { small: { w: 84, h: 44 }, large: { w: 124, h: 66 } },
        sparks: ['#f9a8c4', '#fcd34d', '#fb7185', '#fde68a'],
        // A small firework per click.
        burst: { count: 26, speed: 2.4, colors: ['#ffd257', '#ff5a5f', '#ff8fb3', '#8ee6c4', '#fff3c4'] },
    },
};

/**
 * Santa's sleigh (Christmas) or a swallow, messenger of spring (Tết), flies after the mouse (or to where you tap on touch screens),
 * leaving a trail of gold sparkles; clicks burst into stars or a firework. When the pointer
 * rests it flies off-screen (never parks over content) and makes an occasional
 * fly-by. Never intercepts input
 * (pointer-events: none) and the loop sleeps when nothing moves or the tab is hidden.
 */
export function SeasonCompanion() {
    const { santa, season } = useFestive();
    const enabled = santa && season !== 'none';
    const companion = COMPANIONS[season === 'tet' ? 'tet' : 'christmas'];
    const sleighRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!enabled) return;
        const sleigh = sleighRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!sleigh || !canvas || !ctx) return;

        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const small = () => window.innerWidth < 640;
        const size = () => (small() ? companion.size.small : companion.size.large);
        let { w, h } = size();
        const offscreen = (side: number) => (side >= 0 ? window.innerWidth + 40 : -w - 40);

        // 'follow' tracks the pointer; 'away' means flying off-screen (or a fly-by) — it never parks over content.
        let mode: 'follow' | 'away' = 'away';
        const pos = { x: offscreen(-1), y: small() ? 80 : 110 };
        let target = { x: offscreen(1), y: pos.y + 10 }; // welcome fly-by
        let dir = 1;
        let tilt = 0;
        let lastMove = performance.now();
        let idleMs = small() ? 3500 : 6000;
        let particles: Particle[] = [];
        let frame = 0;
        let running = false;
        let last = performance.now();

        const resize = () => {
            ({ w, h } = size());
            idleMs = small() ? 3500 : 6000;
            canvas.width = Math.round(window.innerWidth * dpr);
            canvas.height = Math.round(window.innerHeight * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            sleigh.style.width = `${w}px`;
            if (mode === 'away') target = { x: offscreen(target.x > 0 ? 1 : -1), y: target.y };
            wake();
        };

        const clamp = (x: number, y: number) => ({
            x: Math.min(window.innerWidth - w * 0.85, Math.max(-w * 0.15, x)),
            y: Math.min(window.innerHeight - h - 6, Math.max(6, y)),
        });

        // Fly above and slightly behind the pointer, nose towards it, so the sleigh never sits under the cursor.
        const follow = (px: number, py: number) => {
            const facing = px >= pos.x + w / 2 ? 1 : -1;
            target = clamp(facing === 1 ? px - w - 18 : px + 18, py - h - 22);
            mode = 'follow';
            lastMove = performance.now();
            wake();
        };

        const burst = (x: number, y: number) => {
            for (let i = 0; i < companion.burst.count; i++) {
                const angle = (Math.PI * 2 * i) / companion.burst.count + Math.random() * 0.3;
                const speed = companion.burst.speed + Math.random() * 2.4;
                particles.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 0.6,
                    life: 0,
                    max: 38 + Math.random() * 22,
                    size: 2 + Math.random() * 2.4,
                    color: companion.burst.colors[i % companion.burst.colors.length],
                    star: i % 2 === 0,
                });
            }
            wake();
        };

        const drawStar = (x: number, y: number, r: number) => {
            ctx.beginPath();
            ctx.moveTo(x, y - r * 1.6);
            ctx.quadraticCurveTo(x, y, x + r * 1.6, y);
            ctx.quadraticCurveTo(x, y, x, y + r * 1.6);
            ctx.quadraticCurveTo(x, y, x - r * 1.6, y);
            ctx.quadraticCurveTo(x, y, x, y - r * 1.6);
            ctx.fill();
        };

        const tick = (now: number) => {
            const dt = Math.min(50, now - last) / 16.67;
            last = now;
            if (mode === 'follow' && now - lastMove > idleMs) leave();

            const dx = target.x - pos.x;
            const dy = target.y - pos.y;
            const ease = 1 - Math.pow(1 - 0.055, dt);
            let vx = dx * ease;
            let vy = dy * ease;
            // Cap the speed so fly-bys glide across instead of shooting off.
            const maxV = (small() ? 6.5 : 9) * dt;
            const v = Math.hypot(vx, vy);
            if (v > maxV) {
                vx = (vx / v) * maxV;
                vy = (vy / v) * maxV;
            }
            pos.x += vx;
            pos.y += vy;
            if (vx > 0.6) dir = 1;
            else if (vx < -0.6) dir = -1;
            tilt += (Math.max(-14, Math.min(14, vy * 2.2)) * dir - tilt) * 0.15;
            sleigh.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${tilt}deg) scaleX(${dir})`;

            // Sparkle trail from the back of the sleigh while moving.
            const speed = Math.hypot(vx, vy);
            if (speed > 0.8 && particles.length < 160) {
                const tailX = dir === 1 ? pos.x + w * 0.05 : pos.x + w * 0.95;
                for (let i = 0; i < Math.min(3, Math.ceil(speed / 3)); i++) {
                    particles.push({
                        x: tailX + (Math.random() - 0.5) * 8,
                        y: pos.y + h * 0.78 + (Math.random() - 0.5) * 6,
                        vx: -dir * (0.3 + Math.random() * 0.6),
                        vy: 0.2 + Math.random() * 0.5,
                        life: 0,
                        max: 30 + Math.random() * 25,
                        size: 1.2 + Math.random() * 1.8,
                        color: companion.sparks[Math.floor(Math.random() * companion.sparks.length)],
                        star: Math.random() < 0.55,
                    });
                }
            }

            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
            particles = particles.filter((p) => p.life < p.max);
            for (const p of particles) {
                p.life += dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += 0.04 * dt;
                p.vx *= 0.985;
                ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
                ctx.fillStyle = p.color;
                if (p.star) drawStar(p.x, p.y, p.size);
                else {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * 0.8, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.globalAlpha = 1;

            const settled = Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && particles.length === 0;
            if (settled) {
                running = false;
                return;
            }
            frame = requestAnimationFrame(tick);
        };

        // Pointer idle: fly off the screen in the current direction.
        function leave() {
            mode = 'away';
            target = { x: offscreen(dir), y: Math.max(6, pos.y - 30) };
        }

        // While idle, an occasional fly-by across the top of the page.
        const flyBy = () => {
            if (mode !== 'away' || document.visibilityState !== 'visible') return;
            const side = Math.random() < 0.5 ? -1 : 1;
            pos.x = offscreen(side);
            pos.y = (small() ? 70 : 90) + Math.random() * (small() ? 80 : 140);
            dir = -side;
            target = { x: offscreen(-side), y: pos.y + (Math.random() - 0.5) * 70 };
            wake();
        };

        function wake() {
            if (running || document.visibilityState !== 'visible') return;
            running = true;
            last = performance.now();
            frame = requestAnimationFrame(tick);
        }

        const onMove = (e: PointerEvent) => {
            if (e.pointerType === 'mouse' || e.pointerType === 'pen') follow(e.clientX, e.clientY);
        };
        const onDown = (e: PointerEvent) => {
            burst(e.clientX, e.clientY);
            if (e.pointerType === 'touch') follow(e.clientX, e.clientY);
        };
        const onVisibility = () => {
            if (document.visibilityState !== 'visible') {
                cancelAnimationFrame(frame);
                running = false;
            } else wake();
        };
        // Idle timer: send the sleigh away when the pointer rests; fly-by every ~30 s while idle.
        const idleTimer = window.setInterval(() => {
            if (mode === 'follow' && performance.now() - lastMove > idleMs) {
                leave();
                wake();
            }
        }, 1500);
        const flyByTimer = window.setInterval(flyBy, 30_000);

        resize();
        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onDown, { passive: true });
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            cancelAnimationFrame(frame);
            window.clearInterval(idleTimer);
            window.clearInterval(flyByTimer);
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerdown', onDown);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [enabled, companion]);

    if (!enabled) return null;
    const Art = companion.Art;
    return (
        <div aria-hidden data-testid="companion-layer" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
            <div ref={sleighRef} data-testid="companion" className="absolute top-0 left-0 will-change-transform" style={{ transformOrigin: '50% 50%' }}>
                <div className="santa-bob drop-shadow-[0_6px_10px_rgb(0_0_0/0.18)]">
                    <Art className="h-auto w-full" />
                </div>
            </div>
        </div>
    );
}
