import { useQuery } from '@tanstack/react-query';
import { BookmarkPlus, Loader2, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { AssistResult } from '@shared/schemas';
import { Button } from '@/components/ui/button';
import { SpeakButton } from '@/components/common/SpeakButton';
import { db, unwrap } from '@/lib/supabase';
import { errorMessage } from '@/lib/api';
import { assist } from '@/features/chat/api';
import { useVocabMutations, type VocabWord } from '@/features/vocabulary/api';
import { useAppConfig, useLearnerContext } from '@/hooks/useUserData';

/**
 * Candidate base forms for a clicked word, most likely first (simple suffix rules,
 * no NLP library): "used" is "use" before "us", "running" is "run".
 */
export function lemmaCandidates(raw: string): string[] {
    const w = raw.toLowerCase().replace(/’/g, "'").replace(/'s$/, '').replace(/[^a-z'-]/g, '');
    const out = new Set([w]);
    /** "runn" → "run"; "" when the stem does not end in a doubled consonant. */
    const undouble = (stem: string) => (/([bdgklmnprt])\1$/.test(stem) ? stem.slice(0, -1) : '');
    if (w.endsWith('ies')) out.add(w.slice(0, -3) + 'y');
    if (w.endsWith('es')) out.add(w.slice(0, -2));
    if (w.endsWith('s')) out.add(w.slice(0, -1));
    if (w.endsWith('ied')) out.add(w.slice(0, -3) + 'y');
    if (w.endsWith('ed')) {
        out.add(w.slice(0, -1));
        out.add(undouble(w.slice(0, -2)));
        out.add(w.slice(0, -2));
    }
    if (w.endsWith('ing')) {
        const stem = w.slice(0, -3);
        // "being" → be, but "making" → make and "hoping" → hope (not hop).
        if (stem.length <= 2) out.add(stem);
        out.add(stem + 'e');
        out.add(undouble(stem));
        out.add(stem);
    }
    return [...out].filter((x) => x.length > 1);
}

/** The entry for the most likely base form (the database returns matches in any order). */
export function pickEntry<W extends { word: string }>(rows: W[], candidates: string[]): W | null {
    const rank = (row: W) => {
        const i = candidates.indexOf(row.word.toLowerCase());
        return i === -1 ? candidates.length : i;
    };
    return rows.length ? rows.reduce((best, row) => (rank(row) < rank(best) ? row : best)) : null;
}

export function WordLookup({ word, context, onClose }: { word: string; context: string; onClose: () => void }) {
    const learner = useLearnerContext();
    const config = useAppConfig();
    const vocab = useVocabMutations();
    const [ai, setAi] = useState<Extract<AssistResult, { task: 'explain_vocab' }>['result']['items'][number] | null>(null);
    const [asking, setAsking] = useState(false);

    const local = useQuery({
        queryKey: ['lookup', word.toLowerCase()],
        queryFn: async () => {
            const candidates = lemmaCandidates(word);
            // Names such as "Monday" are stored capitalised.
            const names = candidates.map((c) => c.charAt(0).toUpperCase() + c.slice(1));
            const rows = unwrap(
                await db().from('vocabulary').select('id, owner_id, word, part_of_speech, ipa, meaning_vi, definition_en, example_en, example_vi, level, topic').in('word', [...candidates, ...names]).limit(20),
            ) as VocabWord[];
            return pickEntry(rows, candidates);
        },
    });

    const askAi = async () => {
        setAsking(true);
        try {
            const res = await assist({ task: 'explain_vocab', text: `${word}\n\nContext: ${context}`.slice(0, 2000), level: learner.level, explanationLanguage: learner.explanationLanguage });
            if (res.task === 'explain_vocab') setAi(res.result.items.find((i) => i.word.toLowerCase().includes(word.toLowerCase())) ?? res.result.items[0] ?? null);
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setAsking(false);
        }
    };

    const entry = local.data;
    const save = () => {
        const saved = (word: string) => ({
            onSuccess: () => void toast.success(`Đã lưu “${word}” vào sổ từ.`),
            onError: (e: Error) => void toast.error(errorMessage(e)),
        });
        // Save the very entry on screen: a search by spelling could return another meaning.
        if (entry) vocab.track.mutate(entry.id, saved(entry.word));
        else if (ai) {
            vocab.saveFromText.mutate(
                { word: ai.word, meaningVi: ai.meaningVi, example: ai.example, ipa: ai.ipa, partOfSpeech: ai.partOfSpeech, definitionEn: ai.definitionEn },
                saved(ai.word),
            );
        }
    };

    return (
        <div data-tone={2} className="tone-block pop-in rounded-2xl p-5 shadow-card-hover" role="dialog" aria-label={`Tra từ ${word}`}>
            <div className="flex items-start justify-between gap-2">
                <p className="flex items-center gap-2 text-2xl font-extrabold text-primary">
                    {entry?.word ?? ai?.word ?? word} <SpeakButton text={entry?.word ?? word} />
                </p>
                <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Đóng">
                    <X className="h-4 w-4" />
                </Button>
            </div>
            {local.isLoading ? (
                <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                    <Loader2 className="h-4 w-4 animate-spin" /> Đang tra…
                </p>
            ) : entry ? (
                <div className="mt-1 space-y-1.5 text-base">
                    <p className="text-muted">
                        {entry.part_of_speech} {entry.ipa}
                    </p>
                    <p className="text-xl font-bold text-fg">{entry.meaning_vi}</p>
                    {entry.definition_en && <p className="text-fg-2">{entry.definition_en}</p>}
                    {entry.example_en && <p className="text-muted italic">{entry.example_en}</p>}
                </div>
            ) : ai ? (
                <div className="mt-1 space-y-1.5 text-base">
                    <p className="text-muted">
                        {ai.partOfSpeech} {ai.ipa}
                    </p>
                    <p className="text-xl font-bold text-fg">{ai.meaningVi}</p>
                    {ai.definitionEn && <p className="text-fg-2">{ai.definitionEn}</p>}
                    {ai.example && <p className="text-muted italic">{ai.example}</p>}
                    <p className="text-xs text-muted">Giải thích do AI tạo, có thể chưa chính xác tuyệt đối.</p>
                </div>
            ) : (
                <div className="mt-2 text-sm text-muted">
                    <p>Từ này chưa có trong kho từ vựng.</p>
                    {config.data?.features.aiText && (
                        <Button size="sm" variant="soft" className="mt-2" onClick={() => void askAi()} loading={asking}>
                            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Hỏi AI theo ngữ cảnh
                        </Button>
                    )}
                </div>
            )}
            {(entry || ai) && (
                <Button className="mt-4 w-full" onClick={save} loading={vocab.saveFromText.isPending || vocab.track.isPending}>
                    <BookmarkPlus className="h-3.5 w-3.5" aria-hidden /> Lưu vào sổ từ
                </Button>
            )}
        </div>
    );
}
