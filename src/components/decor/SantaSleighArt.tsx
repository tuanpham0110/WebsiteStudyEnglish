/**
 * Santa in his sleigh pulled by two reindeer (original line art, facing right).
 * Animations (gallop, waving arm, glowing nose, bobbing) live in index.css.
 */
function Reindeer({ x, lead, delay }: { x: number; lead?: boolean; delay: string }) {
    const fur = '#8b5a2b';
    const legStyle = { animationDelay: delay };
    return (
        <g transform={`translate(${x} 0)`}>
            <g className="deer-leg" style={legStyle} stroke="#6b4226" strokeWidth="2.4" strokeLinecap="round">
                <path d="M-10 52 L-13 66" />
                <path d="M9 52 L12 66" />
            </g>
            <g className="deer-leg deer-leg-alt" style={legStyle} stroke="#5a3820" strokeWidth="2.4" strokeLinecap="round">
                <path d="M-6 52 L-3 66" />
                <path d="M12 52 L16 65" />
            </g>
            <ellipse cx="-15" cy="44" rx="3" ry="2" fill="#f5f5f4" />
            <ellipse cx="0" cy="47" rx="15" ry="7.5" fill={fur} />
            <path d="M9 44 Q15 37 18 30" stroke={fur} strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M8 43 q4 3 9 0" stroke="#d97706" strokeWidth="2" fill="none" />
            <circle cx="12.5" cy="44.5" r="1.4" fill="#fbbf24" />
            <path d="M17 25 L14 15 M15.4 19.5 L11 17.5 M15 17 L17.5 12 M21 24 L23.5 14 M22.4 18.5 L27 16.5" stroke="#a16207" strokeWidth="1.6" strokeLinecap="round" fill="none" />
            <ellipse cx="21" cy="28" rx="6.2" ry="4.3" fill={fur} />
            <path d="M16.5 26 l-3 -2.2 l3.6 0.4 z" fill="#6b4226" />
            <ellipse cx="26" cy="29.6" rx="3.2" ry="2.5" fill="#a0703c" />
            <circle cx="21.2" cy="26.6" r="0.9" fill="#1f2937" />
            <circle className={lead ? 'rudolph-nose' : undefined} cx="29.2" cy="29.2" r={lead ? 2.3 : 1.5} fill={lead ? '#ef4444' : '#3f2a1d'} />
        </g>
    );
}

export function SantaSleighArt({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 240 90" className={className} aria-hidden>
            {/* reins */}
            <path d="M98 46 Q124 41 150 46.5 M150 46.5 Q174 43 199 46.5" stroke="#d97706" strokeWidth="1.5" fill="none" />
            <Reindeer x={150} delay="-0.12s" />
            <Reindeer x={200} lead delay="0s" />

            {/* gift sack */}
            <path d="M24 34 Q21 15 35 12.5 Q49 15 46 34 Z" fill="#92400e" />
            <path d="M30 14 q5 -3 10 0" stroke="#78350f" strokeWidth="2" fill="none" />
            <rect x="29" y="6" width="9" height="8" rx="1" fill="#166534" />
            <path d="M33.5 6v8M29 10h9" stroke="#fbbf24" strokeWidth="1.4" />
            <rect x="38" y="9" width="7" height="6" rx="1" fill="#b91c1c" />
            <path d="M41.5 9v6" stroke="#fde68a" strokeWidth="1.2" />

            {/* Santa */}
            <g>
                <ellipse cx="62" cy="31" rx="13.5" ry="12" fill="#dc2626" />
                <rect x="48.5" y="30" width="27" height="4" fill="#1f2937" />
                <rect x="59.5" y="29.5" width="5" height="5" rx="1" fill="none" stroke="#fbbf24" strokeWidth="1.3" />
                <g className="santa-arm">
                    <path d="M72 25 L81 13" stroke="#dc2626" strokeWidth="4.2" strokeLinecap="round" />
                    <circle cx="81.6" cy="11.6" r="2.8" fill="#166534" />
                    <path d="M76.8 19.6 l3 1.4" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
                </g>
                <circle cx="64" cy="14" r="7" fill="#f6c9a8" />
                <path d="M56.6 14.4 Q57.6 26 64 27 Q70.4 26 71.4 14.4 Q64 19.6 56.6 14.4 Z" fill="#ffffff" />
                <path d="M61 18.6 q3 1.6 6 0" stroke="#e5e7eb" strokeWidth="1.2" fill="none" />
                <circle cx="66.4" cy="12.6" r="0.9" fill="#1f2937" />
                <circle cx="69.6" cy="15.2" r="1.3" fill="#f4a5a5" />
                <path d="M56.5 10.5 Q59.5 0.5 70 2 Q76.5 3.6 79 10.5 Z" fill="#dc2626" />
                <ellipse cx="64.5" cy="10.6" rx="8.6" ry="2.6" fill="#ffffff" />
                <circle cx="79.6" cy="11" r="2.6" fill="#ffffff" />
            </g>

            {/* sleigh */}
            <path d="M12 38 C12 34 16 32 21 32 L84 32 C95 32 101 40 101 50 L101 58 C101 64 97 67 90 67 L23 67 C16 67 12 62 12 56 Z" fill="#b91c1c" />
            <path d="M18 36.5 H88" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
            <path d="M30 50 c0 -6 8 -6 8 0 c0 4 -5 4 -5 1" stroke="#fbbf24" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M58 50 c0 -6 8 -6 8 0 c0 4 -5 4 -5 1" stroke="#fbbf24" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M30 67 V75 M80 67 V75" stroke="#a16207" strokeWidth="2" />
            <path d="M4 75 H93 C101 75 106 71 106 64" stroke="#d97706" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
    );
}
