import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { EnvelopeIcon } from '@/components/decor/TetArt';
import { CopyButton } from '@/components/common/CopyButton';
import { SpeakButton } from '@/components/common/SpeakButton';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { LUCKS } from './content';
import { collection, luckOf, meaningChoices, openEnvelope, readLucks } from './luck';

const ENVELOPES = [1, 2, 3, 4, 5];

/** Pick one of five envelopes a day, guess what the saying means, keep it in the collection. */
export function LuckyPick({ userId }: { userId: string }) {
    const [log, setLog] = useState(() => readLucks(userId));
    const [picked, setPicked] = useState<string | null>(null);
    // The guess is offered only right after opening; coming back shows the meaning at once.
    const [guessing, setGuessing] = useState(false);
    const luck = luckOf(log);
    const found = collection(log);
    const answered = !guessing || picked !== null;

    return (
        <Card>
            <CardHeader title="Hái lộc đầu xuân" description="Mỗi ngày mở một bao lì xì: bên trong là một câu nói hay bằng tiếng Anh." />
            <CardBody>
                {!luck ? (
                    <div className="grid grid-cols-5 gap-2 sm:gap-4">
                        {ENVELOPES.map((n) => (
                            <button
                                key={n}
                                type="button"
                                aria-label={`Mở bao lì xì ${n}`}
                                onClick={() => {
                                    setGuessing(true);
                                    setLog(openEnvelope(userId));
                                }}
                                className="group flex justify-center rounded-lg py-3 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-ring"
                            >
                                <EnvelopeIcon className="h-20 w-auto transition-transform duration-200 group-hover:-translate-y-1 group-hover:rotate-3 sm:h-28" />
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="animate-fade-in">
                        <p className="flex flex-wrap items-center gap-1 text-2xl font-bold text-primary">
                            {luck.en} <SpeakButton text={luck.en} /> <CopyButton text={luck.en} label="Sao chép câu này" />
                        </p>
                        <p className="mt-1 text-sm text-fg-2 italic">{luck.example}</p>
                        {guessing && (
                            <div className="mt-4">
                                <p className="mb-2 text-sm font-medium">Theo bạn, câu này nghĩa là gì?</p>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    {meaningChoices(luck).map((choice) => {
                                        const right = answered && choice === luck.vi;
                                        const wrong = picked === choice && choice !== luck.vi;
                                        return (
                                            <button
                                                key={choice}
                                                type="button"
                                                disabled={answered}
                                                onClick={() => setPicked(choice)}
                                                className={cn(
                                                    'flex items-center justify-between gap-2 rounded-lg border px-4 py-3 text-left text-sm transition-colors',
                                                    right ? 'border-success bg-success-soft' : wrong ? 'border-danger bg-danger-soft' : 'border-border-strong',
                                                    !answered && 'hover:bg-surface-2',
                                                )}
                                            >
                                                {choice}
                                                {right && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-label="Đáp án đúng" />}
                                                {wrong && <XCircle className="h-4 w-4 shrink-0 text-danger" aria-label="Chưa đúng" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                        {answered && (
                            <div className="mt-4 rounded-lg bg-accent-soft p-4 text-sm" role="status">
                                <p className="font-semibold">{luck.vi}</p>
                                <p className="mt-1 text-fg-2">{luck.note}</p>
                            </div>
                        )}
                        <p className="mt-3 text-xs text-muted">Bạn đã hái lộc hôm nay. Mai quay lại mở bao mới nhé!</p>
                    </div>
                )}
                {found.length > 0 && answered && (
                    <details className="mt-4 border-t border-border pt-3 text-sm">
                        <summary className="cursor-pointer font-medium">
                            Bộ sưu tập: <span className="tabular">{found.length}/{LUCKS.length}</span> câu
                        </summary>
                        <ul className="mt-2 divide-y divide-border">
                            {found.map((l) => (
                                <li key={l.id} className="py-2">
                                    <span className="font-medium">{l.en}</span> <span className="text-muted">— {l.vi}</span>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-1 text-xs text-muted">Lưu trên thiết bị này.</p>
                    </details>
                )}
            </CardBody>
        </Card>
    );
}
