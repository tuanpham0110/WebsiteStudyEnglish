import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { Feature } from './feature';
import { BanhChung, Blossom, Envelope, Lantern } from './TetArt';

const INK = '#3b2a4a';
const sparkle = (x: number, y: number, s = 1, fill = '#ffe68a') => (
    <path key={`${x}-${y}`} className="art-twinkle" style={{ animationDelay: `${(x % 7) * 0.3}s` }} transform={`translate(${x} ${y}) scale(${s})`} d="M0-9C1-2 2-1 9 0C2 1 1 2 0 9C-1 2-2 1-9 0C-2-1-1-2 0-9Z" fill={fill} />
);
const note = (x: number, y: number, fill: string, delay = 0) => (
    <g className="art-float" style={{ animationDelay: `${delay}s` }}>
        <path d={`M${x} ${y}v-22l14-4v20`} fill="none" stroke={fill} strokeWidth="3.5" strokeLinejoin="round" />
        <ellipse cx={x - 4} cy={y} rx="5.5" ry="4.2" fill={fill} />
        <ellipse cx={x + 10} cy={y - 5} rx="5.5" ry="4.2" fill={fill} />
    </g>
);
const letter = (x: number, y: number, text: string, fill: string, size = 20) => (
    <text x={x} y={y} fontSize={size} fontWeight="800" textAnchor="middle" fill={fill} fontFamily="'Segoe UI', Arial, sans-serif">
        {text}
    </text>
);

/** Flat illustrations, one per section, on a 200×150 canvas. */
const ART: Record<Feature, ReactNode> = {
    home: (
        <>
            <g fill="#fff" opacity="0.9"><ellipse cx="50" cy="132" rx="34" ry="12" /><ellipse cx="78" cy="124" rx="24" ry="14" /><ellipse cx="142" cy="132" rx="38" ry="12" /><ellipse cx="116" cy="126" rx="22" ry="13" /></g>
            <g className="art-float">
                <path d="M92 112Q100 140 108 112Z" fill="#ffb629" /><path d="M95 112Q100 130 105 112Z" fill="#fff3c4" />
                <path d="M82 84L64 104L68 114L86 102ZM118 84L136 104L132 114L114 102Z" fill="#ff7a59" />
                <path d="M100 14C80 32 78 70 84 112H116C122 70 120 32 100 14Z" fill="#fdf7ff" />
                <path d="M100 14C91 22 86 33 83 46H117C114 33 109 22 100 14Z" fill="#ff5d73" />
                <circle cx="100" cy="66" r="12" fill="#58c7f3" stroke={INK} strokeWidth="3.5" /><path d="M93 62Q98 57 104 59" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <path d="M84 100H116L116 112H84Z" fill="#ffc93c" />
            </g>
            {sparkle(42, 38, 1.1)}{sparkle(160, 30, 0.9)}{sparkle(154, 78, 0.6)}{sparkle(30, 84, 0.6)}
        </>
    ),
    course: (
        <>
            <path d="M10 138L70 44L104 96L132 60L192 138Z" fill="#0f5e4a" /><path d="M70 44L52 72L64 68L72 78L80 66L89 73Z" fill="#fff" /><path d="M132 60L119 77L129 75L136 83L145 77Z" fill="#fff" />
            <path d="M6 138Q60 112 110 124T194 138Z" fill="#8fdc6a" />
            <path d="M40 140C80 132 126 130 104 114C86 102 108 94 116 84" fill="none" stroke="#fff4c9" strokeWidth="9" strokeLinecap="round" /><path d="M40 140C80 132 126 130 104 114C86 102 108 94 116 84" fill="none" stroke="#f0a51f" strokeWidth="1.8" strokeDasharray="6 6" />
            <g className="art-wave"><path d="M70 44V14" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /><path d="M71 14L100 22L71 32Z" fill="#ff5d73" /></g>
            <circle cx="160" cy="32" r="15" fill="#ffd34d" />{sparkle(28, 40, 0.8, '#fff')}{sparkle(120, 28, 0.6)}
        </>
    ),
    today: (
        <>
            <g className="art-spin"><circle cx="152" cy="36" r="17" fill="#ffd34d" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} transform={`rotate(${a} 152 36)`} d="M152 12V4" stroke="#ffd34d" strokeWidth="5" strokeLinecap="round" />)}</g>
            <rect x="40" y="36" width="100" height="98" rx="14" fill="#fff" /><path d="M40 62V50Q40 36 54 36H126Q140 36 140 50V62Z" fill="#ff5d73" />
            <path d="M64 26V46M116 26V46" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => <rect key={`${c}${r}`} x={53 + c * 20} y={74 + r * 18} width="13" height="11" rx="3" fill={(c + r) % 3 === 0 ? '#ffd34d' : (c + r) % 3 === 1 ? '#8fdcf5' : '#e3dcf0'} />))}
            <g className="art-pop"><circle cx="136" cy="116" r="22" fill="#2fbf71" stroke="#fff" strokeWidth="4" /><path d="M126 117L133 124L147 109" stroke="#fff" strokeWidth="5.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
        </>
    ),
    chat: (
        <>
            <g className="art-float"><path d="M104 26H170Q184 26 184 40V70Q184 84 170 84H164L168 98L148 84H104Q90 84 90 70V40Q90 26 104 26Z" fill="#ffd34d" />{[118, 137, 156].map((x, i) => <circle key={x} className="art-dot" style={{ animationDelay: `${i * 0.2}s` }} cx={x} cy="55" r="5.5" fill={INK} />)}</g>
            <path d="M62 36V24" stroke="#fff" strokeWidth="4" strokeLinecap="round" /><circle cx="62" cy="20" r="6" fill="#ff5d73" />
            <rect x="22" y="36" width="80" height="62" rx="20" fill="#fff" /><rect x="32" y="48" width="60" height="36" rx="14" fill={INK} />
            <g className="art-blink"><circle cx="50" cy="64" r="6" fill="#6ff0ff" /><circle cx="74" cy="64" r="6" fill="#6ff0ff" /></g><path d="M54 75Q62 81 70 75" stroke="#6ff0ff" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M38 138V122Q38 104 62 104T86 122V138Z" fill="#dbe7ff" /><circle cx="62" cy="121" r="6" fill="#ff5d73" /><path d="M16 60V74M108 62V74" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
            {sparkle(146, 118, 0.9, '#fff')}
        </>
    ),
    speaking: (
        <>
            {[0, 1, 2].map((i) => <g key={i} className="art-ripple" style={{ animationDelay: `${i * 0.45}s` }} fill="none" stroke="#ffe08a" strokeWidth="5" strokeLinecap="round"><path d={`M${64 - i * 16} ${44 - i * 7}Q${50 - i * 18} 66 ${64 - i * 16} ${88 + i * 7}`} /><path d={`M${136 + i * 16} ${44 - i * 7}Q${150 + i * 18} 66 ${136 + i * 16} ${88 + i * 7}`} /></g>)}
            <rect x="78" y="16" width="44" height="78" rx="22" fill="#fff" /><path d="M78 38Q78 16 100 16T122 38V46H78Z" fill="#8f5bff" /><path d="M86 28H114M82 38H118" stroke="#fff" strokeWidth="3" opacity="0.6" /><rect x="78" y="46" width="44" height="8" fill="#ffd34d" />
            <path d="M68 70Q68 108 100 108T132 70M100 108V130M78 134H122" stroke={INK} strokeWidth="7" fill="none" strokeLinecap="round" />
        </>
    ),
    roleplay: (
        <>
            <g className="art-sway"><path d="M92 40Q136 56 180 36Q190 104 142 124Q94 112 92 40Z" fill="#ffd34d" /><path d="M112 66Q118 58 126 65M148 64Q156 56 163 62" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M116 84Q142 92 164 80Q160 108 141 108T116 84Z" fill={INK} /><path d="M126 101Q142 92 156 99Q150 108 141 108T126 101Z" fill="#ff5d73" /></g>
            <g className="art-float"><path d="M18 26Q62 42 106 20Q118 92 68 112Q18 102 18 26Z" fill="#fff" /><path d="M38 56Q46 62 54 55M76 52Q84 58 91 49" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M46 92Q66 70 88 88" stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M42 66Q36 76 42 80Q49 76 42 66Z" fill="#58c7f3" /></g>
            {sparkle(120, 22, 0.8, '#fff')}{sparkle(28, 126, 0.8)}
        </>
    ),
    vocabulary: (
        <>
            <g transform="rotate(-16 60 90)"><rect x="24" y="42" width="58" height="78" rx="11" fill="#58c7f3" />{letter(53, 94, 'C', '#fff', 40)}</g>
            <g transform="rotate(14 146 90)"><rect x="118" y="42" width="58" height="78" rx="11" fill="#ffd34d" />{letter(147, 94, 'B', INK, 40)}</g>
            <g className="art-float"><rect x="66" y="24" width="68" height="92" rx="13" fill="#fff" />{letter(100, 78, 'Aa', '#ff5d73', 38)}<path d="M80 94H120M88 104H112" stroke="#e3dcf0" strokeWidth="5" strokeLinecap="round" /></g>
            {sparkle(26, 28, 0.9)}{sparkle(172, 26, 0.8, '#fff')}
        </>
    ),
    grammar: (
        <>
            <g className="art-float"><path d="M68 20H100Q96 6 108 6T116 20H146V52Q160 48 160 60T146 68V74H68Z" fill="#ffd34d" />{letter(106, 60, 'V', INK, 30)}</g>
            <path d="M22 80H54Q50 66 62 66T70 80H98V106Q112 102 112 114T98 122V138H22Z" fill="#fff" />{letter(58, 122, 'S', '#ff5d73', 30)}
            <path d="M118 80H180V138H118V124Q132 128 132 114T118 106Z" fill="#6ee7b7" />{letter(154, 122, 'O', INK, 30)}
            {sparkle(40, 38, 1)}{sparkle(178, 40, 0.8, '#fff')}
        </>
    ),
    listening: (
        <>
            <path d="M44 96V78Q44 26 100 26T156 78V96" fill="none" stroke="#fff" strokeWidth="13" /><path d="M56 60Q66 38 100 38" fill="none" stroke="#ffd34d" strokeWidth="4" strokeLinecap="round" />
            <rect x="26" y="80" width="34" height="54" rx="15" fill="#ff5d73" /><rect x="140" y="80" width="34" height="54" rx="15" fill="#ff5d73" /><rect x="50" y="86" width="13" height="42" rx="6" fill={INK} /><rect x="137" y="86" width="13" height="42" rx="6" fill={INK} />
            {[78, 89, 100, 111, 122].map((x, i) => <rect key={x} className="art-bar" style={{ animationDelay: `${i * 0.16}s` }} x={x - 3.5} y={[96, 84, 74, 86, 98][i]} width="7" height={[24, 48, 68, 44, 20][i]} rx="3.5" fill={['#ffd34d', '#6ee7b7', '#fff', '#8fdcf5', '#ffb1c8'][i]} />)}
            {note(24, 48, '#ffd34d')}{note(170, 40, '#fff', 0.8)}
        </>
    ),
    reading: (
        <>
            <path d="M100 58Q66 36 18 48V126Q66 114 100 134Q134 114 182 126V48Q134 36 100 58Z" fill="#b8522b" /><path d="M100 54Q68 34 26 44V118Q68 108 100 126Z" fill="#fff" /><path d="M100 54Q132 34 174 44V118Q132 108 100 126Z" fill="#fff3d6" />
            <path d="M40 62Q66 56 86 68M40 78Q66 72 86 84M40 94Q66 88 86 100M160 62Q134 56 114 68M160 78Q134 72 114 84" stroke="#d9c7b4" strokeWidth="4.5" fill="none" strokeLinecap="round" /><path d="M150 40V72L158 65L166 74V42Z" fill="#ff5d73" />
            <g className="art-float">{letter(62, 32, 'a', '#ffe08a', 26)}{letter(100, 24, 'B', '#fff', 30)}{letter(138, 34, 'c', '#8fdcf5', 26)}</g>{sparkle(28, 22, 0.8)}{sparkle(174, 20, 0.8, '#fff')}
        </>
    ),
    writing: (
        <>
            <g transform="rotate(-6 80 80)"><rect x="34" y="18" width="92" height="116" rx="11" fill="#fff" /><path d="M50 44H110M50 62H110M50 80H94" stroke="#e3dcf0" strokeWidth="6" strokeLinecap="round" /><path className="art-ink" d="M50 104Q60 90 68 102T86 102T102 98" stroke="#ff5d73" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
            <g className="art-write"><path d="M108 108L116 82L162 30Q170 22 178 30T180 46L134 98Z" fill="#ffd34d" /><path d="M162 30Q170 22 178 30T180 46L174 53L155 38Z" fill="#ff7aa8" /><path d="M155 38L174 53L168 60L149 45Z" fill="#dfe6f5" /><path d="M108 108L116 82L134 98Z" fill="#ffe9c7" /><path d="M108 108L111 98L118 104Z" fill={INK} /></g>
            {sparkle(148, 118, 0.9)}{sparkle(22, 40, 0.7, '#fff')}
        </>
    ),
    pronunciation: (
        <>
            <path d="M24 72Q58 30 82 40Q100 48 118 40Q142 30 176 72Q142 122 100 122T24 72Z" fill="#ff5d73" /><path d="M40 72Q72 58 100 64Q128 58 160 72Q132 100 100 100T40 72Z" fill={INK} /><path d="M56 68Q78 60 100 65Q122 60 144 68L138 78Q100 70 62 78Z" fill="#fff" /><path d="M72 95Q100 78 128 95Q114 101 100 101T72 95Z" fill="#ff9db0" /><path d="M56 56Q70 44 82 48" stroke="#ffc2cd" strokeWidth="5" fill="none" strokeLinecap="round" />
            <g className="art-float">{letter(34, 34, 'æ', '#ffe08a', 26)}{letter(168, 36, 'θ', '#fff', 28)}{letter(172, 124, 'ʃ', '#ffe08a', 28)}{letter(28, 126, 'ŋ', '#fff', 26)}</g>
        </>
    ),
    progress: (
        <>
            {[['#8fdcf5', 34, 92, 42], ['#ffd34d', 72, 70, 64], ['#ff7aa8', 110, 50, 84], ['#fff', 148, 26, 108]].map(([fill, x, y, h], i) => <rect key={i} className="art-grow" style={{ animationDelay: `${i * 0.12}s` }} x={x as number} y={y as number} width="26" height={h as number} rx="7" fill={fill as string} />)}
            <path d="M22 78L62 50L96 34L138 12" stroke="#ffe08a" strokeWidth="5.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M124 8L144 8L138 27Z" fill="#ffe08a" /><path d="M20 138H188" stroke="#fff" strokeWidth="5" strokeLinecap="round" />{sparkle(30, 32, 0.9, '#fff')}{sparkle(182, 14, 0.7)}
        </>
    ),
    mistakes: (
        <>
            <rect x="42" y="16" width="104" height="120" rx="12" fill="#ffd34d" /><rect x="54" y="16" width="92" height="120" rx="10" fill="#fff" />{[34, 56, 78, 100, 122].map((y) => <path key={y} d={`M36 ${y - 4}H58`} stroke={INK} strokeWidth="5" strokeLinecap="round" />)}
            <path d="M76 38L88 50M88 38L76 50" stroke="#ff5d73" strokeWidth="6" strokeLinecap="round" /><path d="M100 44H132M100 76H132M74 106H112" stroke="#e3dcf0" strokeWidth="6" strokeLinecap="round" /><path d="M74 76L81 84L93 69" stroke="#2fbf71" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <g className="art-pop"><circle cx="146" cy="110" r="23" fill="#2fbf71" stroke="#fff" strokeWidth="4" /><path d="M136 111L143 118L157 103" stroke="#fff" strokeWidth="5.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>{sparkle(166, 36, 1)}
        </>
    ),
    community: (
        <>
            <rect x="20" y="96" width="50" height="42" rx="5" fill="#8fdcf5" /><rect x="74" y="78" width="54" height="60" rx="5" fill="#fff" /><rect x="132" y="108" width="50" height="30" rx="5" fill="#ff9db0" />{letter(45, 125, '2', INK, 22)}{letter(101, 114, '1', '#e0660f', 28)}{letter(157, 131, '3', INK, 20)}
            <g className="art-float"><path d="M80 24H122V36Q122 60 101 62T80 36Z" fill="#ffd34d" /><path d="M80 28H66Q66 48 83 49M122 28H136Q136 48 119 49" stroke="#ffd34d" strokeWidth="5" fill="none" /><path d="M97 60H105V68H114V75H88V68H97Z" fill="#e79b12" /><path d="M101 30L104 37L111 38L106 43L107 50L101 46L95 50L96 43L91 38L98 37Z" fill="#fff" /></g>
            <circle cx="45" cy="80" r="11" fill="#ffe1c4" /><path d="M34 78Q36 66 46 67T56 78Q46 72 34 78Z" fill={INK} /><circle cx="157" cy="92" r="11" fill="#ffe1c4" /><path d="M146 90Q148 78 158 79T168 90Q158 84 146 90Z" fill="#b8522b" />
            {[[24, 34, '#ff5d73'], [40, 18, '#6ee7b7'], [160, 24, '#fff'], [178, 46, '#ffd34d'], [146, 60, '#8fdcf5']].map(([x, y, f]) => <rect key={`${x}`} className="art-twinkle" x={x as number} y={y as number} width="8" height="8" rx="2" transform={`rotate(24 ${x} ${y})`} fill={f as string} />)}
        </>
    ),
    pro: (
        <>
            <g className="art-float"><path d="M34 112L22 42L66 74L100 22L134 74L178 42L166 112Z" fill="#ffd34d" /><path d="M100 22L134 74L178 42L166 112H100Z" fill="#f5b21c" /><rect x="34" y="112" width="132" height="18" rx="7" fill="#e79b12" /><circle cx="22" cy="40" r="8" fill="#ff5d73" /><circle cx="100" cy="20" r="9" fill="#58c7f3" /><circle cx="178" cy="40" r="8" fill="#ff5d73" /><path d="M100 78L112 92L100 106L88 92Z" fill="#ff5d73" /><path d="M100 78L112 92H88Z" fill="#ff9db0" /><circle cx="60" cy="96" r="6" fill="#6ee7b7" /><circle cx="140" cy="96" r="6" fill="#6ee7b7" /></g>{sparkle(58, 28, 1, '#fff')}{sparkle(146, 20, 0.9, '#fff')}{sparkle(184, 82, 0.7, '#fff')}
        </>
    ),
    profile: (
        <>
            <rect x="26" y="34" width="148" height="98" rx="16" fill="#fff" /><path d="M26 58V50Q26 34 42 34H158Q174 34 174 50V58Z" fill="#ffd34d" /><rect x="88" y="22" width="24" height="20" rx="6" fill={INK} /><circle cx="66" cy="84" r="17" fill="#ffe1c4" /><path d="M48 82Q50 62 68 64T84 82Q68 74 48 82Z" fill={INK} /><path d="M42 122Q44 102 66 102T90 122Z" fill="#ff5d73" /><path d="M106 78H156M106 94H146M106 110H152" stroke="#e3dcf0" strokeWidth="7" strokeLinecap="round" />{sparkle(170, 24, 0.9, '#fff')}{sparkle(24, 22, 0.8)}
        </>
    ),
    settings: (
        <>
            <g className="art-gear" style={{ transformOrigin: '78px 82px' }}>{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} transform={`rotate(${a} 78 82)`} x="69" y="30" width="18" height="22" rx="5" fill="#fff" />)}<circle cx="78" cy="82" r="39" fill="#fff" /><circle cx="78" cy="82" r="17" fill="#ff5d73" /></g>
            <g className="art-gear art-gear-back" style={{ transformOrigin: '146px 50px' }}>{[0, 60, 120, 180, 240, 300].map((a) => <rect key={a} transform={`rotate(${a} 146 50)`} x="139" y="18" width="14" height="16" rx="4" fill="#ffd34d" />)}<circle cx="146" cy="50" r="24" fill="#ffd34d" /><circle cx="146" cy="50" r="10" fill={INK} /></g>
            <rect x="122" y="104" width="58" height="26" rx="13" fill="#6ee7b7" /><circle cx="166" cy="117" r="10" fill="#fff" />
        </>
    ),
    tet: (
        <>
            <g className="art-sway"><path d="M50 0V20" stroke="#ffe08a" strokeWidth="2" /><Lantern x={50} y={16} s={1.25} /></g>
            <BanhChung x={78} y={114} s={1.05} /><BanhChung x={132} y={114} s={1.05} /><BanhChung x={105} y={74} s={1.05} />
            <g className="art-float"><Envelope x={164} y={44} s={1.15} rotate={14} /></g><Blossom x={150} y={24} s={1.1} tone="mai" /><Blossom x={26} y={112} s={1.2} /><Blossom x={104} y={28} s={0.8} />
        </>
    ),
    admin: (
        <>
            <path d="M100 14L160 34V74Q160 114 100 138Q40 114 40 74V34Z" fill="#fff" /><path d="M100 14L160 34V74Q160 114 100 138Z" fill="#dfe6f5" /><path d="M74 76L93 96L128 56" stroke="#2fbf71" strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" />{sparkle(30, 28, 0.9)}{sparkle(174, 34, 0.8, '#fff')}
        </>
    ),
};

/** Decorative illustration of a section. */
export function FeatureArt({ feature, className }: { feature: Feature; className?: string }) {
    return (
        <svg viewBox="0 0 200 150" className={cn('overflow-visible', className)} aria-hidden data-testid="feature-art">
            {ART[feature]}
        </svg>
    );
}
