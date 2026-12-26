import { Fragment, type ReactNode } from 'react';
import { Check, CheckCircle2, Star, X, XCircle } from 'lucide-react';
import { FeatureArt } from '@/components/decor/FeatureArt';
import { useFeature } from '@/components/decor/feature';
import { cn } from '@/lib/cn';
import type { SrsRating } from '@/lib/fsrs';
import { SpeakButton } from './SpeakButton';

/** Colours of the tone palette (index.css). */
export type Tone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
const CYCLE: Tone[] = [2, 5, 3, 4, 6, 7, 8, 1];
/** A different colour for each item of a list, always in the same order. */
export const toneAt = (i: number): Tone => CYCLE[i % CYCLE.length];

/** What kind of question this is, how far along, and a thick progress bar. */
export function StudyHeader({ label, count, value, max, progressLabel }: { label: ReactNode; count: ReactNode; value: number; max: number; progressLabel: string }) {
    const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
    return (
        <div className="mb-5">
            <div className="mb-3 flex items-center justify-between gap-3">
                <span className="rounded-full bg-primary px-3.5 py-1 text-sm font-bold text-primary-fg shadow-card">{label}</span>
                <span className="tabular rounded-full bg-primary-soft px-3 py-1 text-sm font-bold text-primary">{count}</span>
            </div>
            <div role="progressbar" aria-label={progressLabel} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)} className="h-4 overflow-hidden rounded-full bg-primary-soft p-0.5 shadow-inner">
                <div className="bar-glint bar-fill h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

/** The coloured stage where the word or question of the moment is shown. */
export function Stage({ children, art = false, className }: { children: ReactNode; art?: boolean; className?: string }) {
    const feature = useFeature();
    return (
        <div className={cn('hero-panel hero-even hero-ink rounded-3xl px-5 py-7 text-center shadow-card-hover sm:px-8', className)}>
            {art && <FeatureArt feature={feature} className="mx-auto mb-3 h-20" />}
            {children}
        </div>
    );
}

/** A chunky answer button. `state` is set once the answer has been checked. */
export function OptionTile({ index, selected, state, disabled, onClick, children, role }: { index: number; selected?: boolean; state?: 'right' | 'wrong' | 'off'; disabled?: boolean; onClick: () => void; children: ReactNode; role?: 'radio' }) {
    return (
        <button
            type="button"
            role={role}
            aria-checked={role ? Boolean(selected) : undefined}
            data-tone={[2, 5, 3, 4][index % 4]}
            data-state={state ?? (selected ? 'picked' : undefined)}
            disabled={disabled}
            onClick={onClick}
            className="option-tile flex min-h-16 items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-base font-semibold"
        >
            <i aria-hidden className="option-key flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base font-extrabold not-italic">
                {String.fromCharCode(65 + index)}
            </i>
            <span className="min-w-0 flex-1">{children}</span>
            {state === 'right' && <Check className="h-6 w-6 shrink-0" strokeWidth={3} aria-label="Đáp án đúng" />}
            {state === 'wrong' && <X className="h-6 w-6 shrink-0" strokeWidth={3} aria-label="Sai" />}
        </button>
    );
}

/** Right / nearly / wrong, with the explanation underneath. */
export function Verdict({ kind, title, children }: { kind: 'right' | 'close' | 'wrong'; title: ReactNode; children?: ReactNode }) {
    const Icon = kind === 'right' ? Check : X;
    return (
        <div
            role="status"
            className={cn('pop-in mt-5 flex items-start gap-4 rounded-2xl border-2 p-4 sm:p-5', kind === 'right' ? 'border-success/40 bg-success-soft' : kind === 'close' ? 'border-warning/40 bg-warning-soft' : 'border-danger/40 bg-danger-soft')}
        >
            <span aria-hidden className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-card-hover', kind === 'right' ? 'bg-[#15803d]' : kind === 'close' ? 'bg-[#b45309]' : 'bg-[#be123c]')}>
                <Icon className="h-7 w-7" strokeWidth={3.2} />
            </span>
            <div className="min-w-0 flex-1 space-y-1 text-base">
                <p className={cn('text-xl font-extrabold', kind === 'right' ? 'text-success' : kind === 'close' ? 'text-warning' : 'text-danger')}>{title}</p>
                {children}
            </div>
        </div>
    );
}

const praise = (pct: number) => (pct >= 90 ? 'Xuất sắc!' : pct >= 70 ? 'Làm tốt lắm!' : pct >= 50 ? 'Khá ổn, ôn thêm một chút nhé' : 'Chưa sao, xem lại đáp án rồi thử lại nhé');

/** End of a round: score ring, stars and an encouraging line that matches the score. */
export function ScoreSummary({ correct, total, unit, children, action }: { correct: number; total: number; unit: string; children?: ReactNode; action?: ReactNode }) {
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0;
    return (
        <div className="mx-auto max-w-2xl">
            <Stage className="pop-in">
                <div className="mb-4 flex items-end justify-center gap-2" role="img" aria-label={`${stars} trên 3 sao`}>
                    {[1, 0, 2].map((rank, i) => (
                        <Star key={rank} aria-hidden className={cn(i === 1 ? 'mb-2 h-14 w-14' : 'h-10 w-10', rank < stars ? 'fill-[#ffd34d] text-[#ffd34d]' : 'fill-white/15 text-white/50')} strokeWidth={1.5} />
                    ))}
                </div>
                <div className="relative mx-auto h-36 w-36">
                    <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
                        <circle cx="60" cy="60" r="52" fill="none" stroke="rgb(255 255 255 / 0.22)" strokeWidth="11" />
                        {pct > 0 && <circle cx="60" cy="60" r="52" fill="none" stroke="#ffd34d" strokeWidth="11" strokeLinecap="round" pathLength="100" strokeDasharray={`${pct} 100`} />}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <p className="tabular text-4xl font-extrabold">
                            {correct}/{total}
                        </p>
                        <p className="text-xs font-semibold text-hero-muted">{unit}</p>
                    </div>
                </div>
                <p className="mt-4 text-2xl font-extrabold">{praise(pct)}</p>
                {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
            </Stage>
            {children && <div className="mt-5">{children}</div>}
        </div>
    );
}

/** One idea on a coloured block with an icon. */
export function Block({ tone, icon, title, children, className, action }: { tone: Tone; icon?: ReactNode; title?: ReactNode; children?: ReactNode; className?: string; action?: ReactNode }) {
    return (
        <section data-tone={tone} className={cn('tone-block rounded-2xl p-4 sm:p-5', className)}>
            {title && (
                <div className="mb-3 flex items-center gap-3">
                    {icon && <span aria-hidden className="tone-cover flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-card [&_svg]:h-5 [&_svg]:w-5">{icon}</span>}
                    <h3 className="tone-ink min-w-0 flex-1 text-lg font-extrabold">{title}</h3>
                    {action}
                </div>
            )}
            {children}
        </section>
    );
}

/** A wrong sentence next to the right one. */
export function Contrast({ wrong, right, note, translation }: { wrong?: string; right?: string; note?: ReactNode; translation?: ReactNode }) {
    return (
        <div className="overflow-hidden rounded-2xl border-2 border-border bg-surface text-base shadow-card">
            {wrong && (
                <p className="flex items-center gap-3 bg-danger-soft px-4 py-3">
                    <XCircle className="h-6 w-6 shrink-0 text-danger" aria-label="Sai" />
                    <span className="text-fg-2 line-through decoration-danger decoration-2">{wrong}</span>
                </p>
            )}
            {right && (
                <p className="flex items-center gap-3 bg-success-soft px-4 py-3">
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-success" aria-label="Đúng" />
                    <strong className="min-w-0 flex-1 text-fg">{right}</strong>
                    <SpeakButton text={right} />
                </p>
            )}
            {(note || translation) && (
                <div className="space-y-1 px-4 py-3 text-[15px] text-fg-2">
                    {translation && <p>{translation}</p>}
                    {note && <p>{note}</p>}
                </div>
            )}
        </div>
    );
}

/** "S + have/has + V3" as coloured pieces. The text itself is unchanged. */
export function Formula({ text, className }: { text: string; className?: string }) {
    let piece = -1;
    return (
        <p className={cn('text-lg leading-[2.6] font-bold', className)}>
            {text.split(/( \+ | · | → | = )/).map((part, i) => {
                if (i % 2) return <span key={i} className="mx-0.5 font-extrabold text-muted">{part}</span>;
                if (!part) return <Fragment key={i} />;
                piece++;
                return (
                    <span key={i} data-tone={toneAt(piece)} className="tone-block tone-ink rounded-xl px-3 py-1.5 [box-decoration-break:clone]">
                        {part}
                    </span>
                );
            })}
        </p>
    );
}

/** Lesson text: the first paragraph leads, the others become coloured blocks with real lists. */
export function Explained({ text }: { text: string }) {
    const [lead, ...rest] = text.trim().split(/\n\s*\n/);
    const lines = (block: string) =>
        block.split('\n').map((line, i) => {
            const item = /^\s*[•\-–]\s+(.*)$/.exec(line);
            return item ? (
                <p key={i} className="flex gap-2.5">
                    <span aria-hidden className="tone-cover mt-2.5 h-2 w-2 shrink-0 rounded-full" />
                    <span>{item[1]}</span>
                </p>
            ) : (
                <p key={i}>{line}</p>
            );
        });
    return (
        <div className="space-y-4 text-base leading-relaxed text-fg sm:text-[17px]">
            <div data-tone={8} className="space-y-1.5 text-lg font-medium">{lines(lead)}</div>
            {rest.length > 0 && (
                <div className={cn('grid gap-4', rest.length > 1 && 'lg:grid-cols-2')}>
                    {rest.map((block, i) => (
                        <div key={i} data-tone={toneAt(i)} className={cn('tone-block space-y-1.5 rounded-2xl p-4 sm:p-5', rest.length > 1 && rest.length % 2 === 1 && i === rest.length - 1 && 'lg:col-span-2')}>
                            {lines(block)}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

/** Round initial of a speaker; each speaker keeps one colour. */
export function Avatar({ name, tone, className }: { name: string; tone: Tone; className?: string }) {
    return (
        <span aria-hidden data-tone={tone} className={cn('tone-cover flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base font-extrabold uppercase shadow-card', className)}>
            {name.slice(0, 1)}
        </span>
    );
}

/** One line of a dialogue, left or right like a chat. */
export function DialogueLine({ speaker, tone, mine, active, children }: { speaker: string; tone: Tone; mine?: boolean; active?: boolean; children: ReactNode }) {
    return (
        <div className={cn('flex items-end gap-2.5', mine && 'flex-row-reverse')}>
            <Avatar name={speaker} tone={tone} />
            <div data-tone={tone} className={cn('tone-block max-w-[82%] rounded-2xl px-4 py-3 text-base shadow-card', mine ? 'rounded-br-md' : 'rounded-bl-md', active && 'ring-4 ring-primary/35')}>
                <p className="tone-ink text-sm font-extrabold">{speaker}</p>
                {children}
            </div>
        </div>
    );
}

const RATING: { value: SrsRating; label: string; tone: Tone }[] = [
    { value: 0, label: 'Quên', tone: 1 },
    { value: 1, label: 'Khó', tone: 5 },
    { value: 2, label: 'Nhớ', tone: 2 },
    { value: 3, label: 'Dễ', tone: 3 },
];

/** How well was it remembered? Each button shows when the card comes back. */
export function RatingButtons({ preview, disabled, onRate, forgotLabel }: { preview: Record<SrsRating, string> | string[] | null; disabled: boolean; onRate: (rating: SrsRating) => void; forgotLabel?: string }) {
    return (
        <div className="mt-5">
            <p className="mb-2.5 text-center text-sm font-semibold text-fg-2">Bạn nhớ đến đâu? Chọn để hẹn ngày ôn lại.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {RATING.map((r) => (
                    <button key={r.value} type="button" data-tone={r.tone} disabled={disabled || !preview} onClick={() => onRate(r.value)} className="chunky rounded-2xl px-2 py-3 text-base font-extrabold">
                        {r.value === 0 && forgotLabel ? forgotLabel : r.label}
                        <span className="block text-sm font-semibold">{preview ? preview[r.value] : '…'}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}
