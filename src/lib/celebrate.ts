import { seasonOf } from './season';

/** A short shower of petals (or paper in other seasons) after an achievement. Decorative: does nothing under "reduce motion". */
export function celebrate() {
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;z-index:70;pointer-events:none';
    document.body.append(canvas);
    const tet = (document.documentElement.dataset.season ?? seasonOf()) === 'tet';
    const colors = tet ? ['#ffc2d6', '#f78fb3', '#ffdf6b', '#fbbf24', '#e8343a'] : ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f0abfc'];
    const bits = Array.from({ length: 90 }, (_, i) => {
        const side = i % 2 ? 1 : 0;
        return { x: side * w, y: h * 0.75, vx: (side ? -1 : 1) * (3 + Math.random() * 9), vy: -(8 + Math.random() * 9), r: 4 + Math.random() * 6, a: Math.random() * 6, color: colors[i % colors.length] };
    });
    const start = performance.now();
    let last = start;
    const tick = (now: number) => {
        const dt = Math.min(40, now - last) / 16.7;
        last = now;
        const age = (now - start) / 2600;
        if (age >= 1) return canvas.remove();
        ctx.clearRect(0, 0, w, h);
        ctx.globalAlpha = age < 0.7 ? 1 : (1 - age) / 0.3;
        for (const b of bits) {
            b.vy += 0.26 * dt;
            b.vx *= 0.985;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.a += 0.09 * dt;
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.a);
            ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(b.a * 1.3)));
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.moveTo(0, b.r);
            ctx.bezierCurveTo(-b.r * 1.1, b.r * 0.2, -b.r * 0.7, -b.r, 0, -b.r * 0.7);
            ctx.bezierCurveTo(b.r * 0.7, -b.r, b.r * 1.1, b.r * 0.2, 0, b.r);
            ctx.fill();
            ctx.restore();
        }
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}
