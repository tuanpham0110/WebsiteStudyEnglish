import { useMemo, useState } from 'react';
import { BookmarkCheck, BookmarkPlus } from 'lucide-react';
import { toast } from 'sonner';
import { SpeakButton } from '@/components/common/SpeakButton';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { errorMessage } from '@/lib/api';
import { useTrackedWords, useVocabMutations } from '@/features/vocabulary/api';
import { TET_WORDS, type TetWord } from './content';

const FIRST = 8;

export function TetWords() {
    const [all, setAll] = useState(false);
    const tracked = useTrackedWords();
    const { saveFromText } = useVocabMutations();
    const saved = useMemo(() => new Set((tracked.data ?? []).map((t) => t.vocabulary.word.toLowerCase())), [tracked.data]);
    const saving = saveFromText.isPending ? saveFromText.variables.word : null;

    const save = (w: TetWord) =>
        saveFromText.mutate(
            { word: w.word, meaningVi: w.vi, example: w.example, ipa: w.ipa, partOfSpeech: w.pos, definitionEn: w.en },
            { onSuccess: () => toast.success(`Đã thêm “${w.word}” vào sổ từ.`), onError: (e) => toast.error(errorMessage(e)) },
        );

    return (
        <Card>
            <CardHeader
                title="Từ vựng ngày Tết"
                description="Đủ để kể cho bạn bè nước ngoài nghe về Tết. Từ đã lưu sẽ vào lịch ôn tập."
                action={<ButtonLink to="/app/vocabulary?tab=mine" variant="ghost" size="sm">Sổ từ</ButtonLink>}
            />
            <ul className="mt-3 divide-y divide-border border-t border-border">
                {(all ? TET_WORDS : TET_WORDS.slice(0, FIRST)).map((w) => (
                    <li key={w.word} className="flex items-start justify-between gap-3 px-5 py-3">
                        <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-x-2">
                                <span className="font-semibold">{w.word}</span>
                                <span className="text-sm text-muted">{w.ipa}</span>
                                <SpeakButton text={w.word} />
                            </p>
                            <p className="text-sm">{w.vi}</p>
                            <p className="mt-0.5 text-sm text-muted italic">{w.example}</p>
                        </div>
                        {saved.has(w.word.toLowerCase()) ? (
                            <span className="flex h-8 shrink-0 items-center gap-1 text-sm text-success">
                                <BookmarkCheck className="h-4 w-4" aria-hidden /> Đã lưu
                            </span>
                        ) : (
                            <Button variant="soft" size="sm" className="shrink-0" onClick={() => save(w)} loading={saving === w.word} disabled={saveFromText.isPending || tracked.isLoading} aria-label={`Lưu “${w.word}”`}>
                                <BookmarkPlus className="h-4 w-4" aria-hidden /> Lưu
                            </Button>
                        )}
                    </li>
                ))}
            </ul>
            {!all && (
                <div className="border-t border-border p-3 text-center">
                    <Button variant="ghost" size="sm" onClick={() => setAll(true)}>
                        Xem đủ {TET_WORDS.length} từ
                    </Button>
                </div>
            )}
        </Card>
    );
}
