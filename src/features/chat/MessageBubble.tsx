import { useState } from 'react';
import { AlertCircle, BookOpen, Bot, Languages, Loader2, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import type { AssistResult, Correction } from '@shared/schemas';
import type { ExplanationLanguage, Level } from '@shared/constants';
import { CopyButton } from '@/components/common/CopyButton';
import { Avatar } from '@/components/common/study';
import { SpeakButton } from '@/components/common/SpeakButton';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/api';
import { assist } from './api';

export type ChatMessage = {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    correction?: Correction | null;
    translation_vi?: string | null;
    status: 'done' | 'streaming' | 'error';
    error?: string;
    persisted: boolean;
    /** Set for messages read from the database (the cursor for older pages). */
    created_at?: string;
};

export function CorrectionCard({ correction }: { correction: Correction }) {
    if (!correction.hasErrors) return null;
    return (
        <div className="mt-2.5 w-full max-w-lg overflow-hidden rounded-2xl border-2 border-warning/40 bg-surface text-base shadow-card" aria-label="Gợi ý sửa lỗi">
            <p className="flex items-center gap-2 bg-warning-soft px-4 py-2 text-sm font-extrabold text-warning">
                <Wand2 className="h-4 w-4" aria-hidden /> Gợi ý sửa
            </p>
            <dl>
                <div className="bg-danger-soft px-4 py-2.5">
                    <dt className="text-xs font-semibold text-danger">Bạn đã viết</dt>
                    <dd className="text-fg-2 line-through decoration-danger/60">{correction.original}</dd>
                </div>
                <div className="bg-success-soft px-4 py-2.5">
                    <dt className="text-xs font-semibold text-success">Câu đúng</dt>
                    <dd className="flex items-center gap-2 text-lg font-bold text-fg">
                        {correction.corrected}
                        <SpeakButton text={correction.corrected} />
                    </dd>
                </div>
                {correction.explanation && (
                    <div className="px-4 pt-2.5">
                        <dt className="text-xs font-semibold text-muted">Giải thích</dt>
                        <dd className="text-fg">{correction.explanation}</dd>
                    </div>
                )}
                {correction.example && (
                    <div className="px-4 pt-1.5">
                        <dt className="text-xs font-semibold text-muted">Ví dụ thêm</dt>
                        <dd className="text-fg-2 italic">{correction.example}</dd>
                    </div>
                )}
                <div className="h-3" />
            </dl>
        </div>
    );
}

function AssistPanel({ result }: { result: AssistResult }) {
    if (result.task === 'translate') {
        return <p className="text-base text-fg-2">{result.result.translation}</p>;
    }
    if (result.task === 'rewrite') {
        return (
            <div className="space-y-1.5 text-base">
                <p className="flex items-center gap-1 font-medium text-fg">
                    {result.result.natural} <SpeakButton text={result.result.natural} />
                </p>
                {result.result.alternatives.map((a, i) => (
                    <p key={`${i}-${a}`} className="text-fg-2">
                        • {a}
                    </p>
                ))}
                <p className="text-sm text-muted">{result.result.explanation}</p>
            </div>
        );
    }
    if (result.task === 'explain_vocab') {
        if (result.result.items.length === 0) return <p className="text-base text-muted">Không có từ nào cần giải thích.</p>;
        return (
            <ul className="space-y-2 text-base">
                {result.result.items.map((item) => (
                    <li key={item.word}>
                        <p className="flex flex-wrap items-center gap-x-2 font-semibold text-fg">
                            {item.word}
                            {item.partOfSpeech && <span className="text-sm font-normal text-muted">{item.partOfSpeech}</span>}
                            {item.ipa && <span className="text-sm font-normal text-muted">{item.ipa}</span>}
                            <SpeakButton text={item.word} />
                        </p>
                        <p className="text-fg-2">{item.meaningVi}</p>
                        {item.definitionEn && <p className="text-sm text-muted">{item.definitionEn}</p>}
                        {item.example && <p className="text-sm text-muted italic">{item.example}</p>}
                    </li>
                ))}
            </ul>
        );
    }
    return <CorrectionCard correction={result.result} />;
}

export function MessageBubble({
    message,
    level,
    explanationLanguage,
    onRetry,
    aiEnabled,
}: {
    message: ChatMessage;
    level: Level;
    explanationLanguage: ExplanationLanguage;
    onRetry?: () => void;
    aiEnabled: boolean;
}) {
    const [panel, setPanel] = useState<AssistResult | null>(
        message.translation_vi ? { task: 'translate', result: { translation: message.translation_vi } } : null,
    );
    const [busy, setBusy] = useState<string | null>(null);
    const isUser = message.role === 'user';

    const run = async (task: 'translate' | 'explain_vocab' | 'rewrite') => {
        if (panel?.task === task) return setPanel(null);
        setBusy(task);
        try {
            const result = await assist({
                task,
                text: message.content,
                level,
                explanationLanguage,
                messageId: task === 'translate' && message.persisted ? message.id : undefined,
            });
            setPanel(result);
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setBusy(null);
        }
    };

    return (
        <div className={cn('flex gap-2.5', isUser && 'flex-row-reverse')}>
            {isUser ? <Avatar name="Bạn" tone={7} className="hidden sm:flex" /> : <span aria-hidden className="art-disc flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-card"><Bot className="h-6 w-6 text-white" /></span>}
            <div className={cn('flex min-w-0 flex-1 flex-col', isUser ? 'items-end' : 'items-start')}>
            <div
                className={cn(
                    'max-w-[92%] rounded-2xl px-4 py-3 text-base leading-relaxed whitespace-pre-wrap sm:max-w-[80%]',
                    isUser ? 'rounded-br-md bg-primary text-primary-fg shadow-card' : 'rounded-bl-md border border-primary/20 bg-primary-soft text-fg shadow-card',
                    message.status === 'error' && 'border border-danger/40',
                )}
            >
                {message.content || (message.status === 'streaming' ? <span className="text-muted">Đang soạn câu trả lời…</span> : null)}
                {message.status === 'streaming' && message.content && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-current align-middle opacity-60" aria-hidden />}
            </div>

            {message.status === 'error' && (
                <div className="mt-1.5 flex items-center gap-2 text-sm text-danger" role="alert">
                    <AlertCircle className="h-4 w-4" aria-hidden />
                    <span>{message.error}</span>
                    {onRetry && (
                        <Button size="sm" variant="outline" onClick={onRetry}>
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Thử lại
                        </Button>
                    )}
                </div>
            )}

            {isUser && message.correction && <CorrectionCard correction={message.correction} />}

            {message.status === 'done' && message.content && (
                <div className={cn('mt-1 flex flex-wrap items-center gap-1', isUser ? 'justify-end' : 'justify-start')}>
                    <SpeakButton text={message.content} />
                    <CopyButton text={message.content} />
                    {aiEnabled && !isUser && (
                        <Button variant="ghost" size="sm" className="h-8 rounded-full px-3 text-[13px]" onClick={() => void run('translate')} aria-pressed={panel?.task === 'translate'}>
                            {busy === 'translate' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />} Dịch
                        </Button>
                    )}
                    {aiEnabled && (
                        <Button variant="ghost" size="sm" className="h-8 rounded-full px-3 text-[13px]" onClick={() => void run('explain_vocab')} aria-pressed={panel?.task === 'explain_vocab'}>
                            {busy === 'explain_vocab' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BookOpen className="h-3.5 w-3.5" />} Từ vựng
                        </Button>
                    )}
                    {aiEnabled && isUser && (
                        <Button variant="ghost" size="sm" className="h-8 rounded-full px-3 text-[13px]" onClick={() => void run('rewrite')} aria-pressed={panel?.task === 'rewrite'}>
                            {busy === 'rewrite' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} Tự nhiên hơn
                        </Button>
                    )}
                </div>
            )}

            {panel && (
                <div data-tone={6} className="tone-block mt-2 max-w-[92%] animate-fade-in rounded-2xl p-4 sm:max-w-[80%]">
                    <AssistPanel result={panel} />
                </div>
            )}
            </div>
        </div>
    );
}
