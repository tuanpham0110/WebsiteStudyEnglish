import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { BookmarkCheck, BookmarkPlus, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { LEVELS } from '@shared/constants';
import { Button } from '@/components/ui/button';
import { Card, PageHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Input, Select } from '@/components/ui/form';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { TabPanel, Tabs } from '@/components/ui/tabs';
import { LevelBadge } from '@/components/common/LevelTile';
import { SpeakButton } from '@/components/common/SpeakButton';
import { SaveOfflineButton } from '@/components/common/SaveOfflineButton';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useLearnerContext } from '@/hooks/useUserData';
import { errorMessage } from '@/lib/api';
import { cn } from '@/lib/cn';
import { isDue } from '@/lib/fsrs';
import { TOPIC_LABEL, useCatalog, useCatalogPages, useTrackedWords, useVocabMutations, type TrackedWord, type VocabWord } from './api';
import { ReviewDeck } from './ReviewDeck';
import { TypingPractice } from './TypingPractice';
import { VocabQuiz } from './VocabQuiz';
import { toWordInput, WordFormDialog } from './WordForm';

type Tab = 'browse' | 'mine' | 'review' | 'typing' | 'quiz';
const STATUS_LABEL = { learning: 'Đang học', review: 'Đang ôn', mastered: 'Đã thuộc' } as const;

function WordRow({ word, tracked, actions }: { word: VocabWord; tracked?: TrackedWord; actions: React.ReactNode }) {
    return (
        <li data-level={word.level ?? 'A1'} className="tone-block flex flex-col overflow-hidden rounded-2xl shadow-card transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
            <div className="flex flex-1 items-start gap-4 p-4">
                <span aria-hidden className="level-solid hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-extrabold uppercase shadow-card sm:flex">
                    {word.word.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="tone-ink text-xl font-extrabold">{word.word}</span>
                        <SpeakButton text={word.word} />
                        {word.ipa && <span className="text-sm text-muted">{word.ipa}</span>}
                        {word.part_of_speech && <span className="text-sm text-muted italic">{word.part_of_speech}</span>}
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-fg">{word.meaning_vi}</p>
                    {word.definition_en && <p className="text-[15px] text-fg-2">{word.definition_en}</p>}
                    {word.example_en && (
                        <p className="mt-2 text-[15px] text-fg-2 italic">
                            {word.example_en}
                            {word.example_vi && <span className="block text-muted not-italic">{word.example_vi}</span>}
                        </p>
                    )}
                </div>
            </div>
            <div className="flex items-center justify-between gap-2 bg-surface px-4 py-2">
                <p className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {word.level && <LevelBadge level={word.level} />}
                    {word.topic && TOPIC_LABEL[word.topic] && <Badge tone="accent">{TOPIC_LABEL[word.topic]}</Badge>}
                    {word.owner_id && <Badge tone="primary">Của tôi</Badge>}
                    {tracked && <Badge tone={tracked.status === 'mastered' ? 'success' : 'neutral'}>{STATUS_LABEL[tracked.status]}</Badge>}
                </p>
                <div className="flex shrink-0 items-center gap-1">{actions}</div>
            </div>
        </li>
    );
}

export default function VocabularyPage() {
    const [params, setParams] = useSearchParams();
    const tab = (['browse', 'mine', 'review', 'typing', 'quiz'].includes(params.get('tab') ?? '') ? params.get('tab') : 'browse') as Tab;
    const learner = useLearnerContext();
    const [level, setLevel] = useState<string>('');
    const [topic, setTopic] = useState('');
    // Quick search (Ctrl+K) opens this page with ?q=word, also while it is already open.
    const asked = params.get('q') ?? '';
    const [search, setSearch] = useState(asked);
    // By navigation, not by text: asking for the same word again must work too.
    const { key: visit } = useLocation();
    const [lastVisit, setLastVisit] = useState(visit);
    if (visit !== lastVisit) {
        setLastVisit(visit);
        if (asked) {
            setSearch(asked);
            setLevel('');
            setTopic('');
        }
    }
    const [mineFilter, setMineFilter] = useState<'all' | 'favorite' | 'learning' | 'mastered' | 'personal'>('all');
    const [editing, setEditing] = useState<Partial<VocabWord> | null>(null);
    const [deleting, setDeleting] = useState<VocabWord | null>(null);
    useStudyTimer('vocabulary');

    // One query per pause in typing, not per key.
    const [query, setQuery] = useState(asked);
    useEffect(() => {
        const timer = setTimeout(() => setQuery(search), 300);
        return () => clearTimeout(timer);
    }, [search]);
    const catalog = useCatalogPages({ level: level || undefined, topic: topic || undefined, search: query });
    const words = useMemo(() => catalog.data?.pages.flatMap((p) => p.words) ?? [], [catalog.data]);
    const total = catalog.data?.pages[0]?.total ?? words.length;
    const levelCatalog = useCatalog({ level: learner.level }, tab === 'quiz' || tab === 'typing');
    const tracked = useTrackedWords();
    const m = useVocabMutations();
    const trackedMap = useMemo(() => new Map((tracked.data ?? []).map((t) => [t.vocabulary_id, t])), [tracked.data]);
    const dueCount = (tracked.data ?? []).filter((t) => isDue(t)).length;

    const setTab = (t: Tab) => setParams(t === 'browse' ? {} : { tab: t }, { replace: true });
    const notify = (p: Promise<unknown>, ok: string) => p.then(() => toast.success(ok)).catch((e) => toast.error(errorMessage(e)));

    const mine = (tracked.data ?? []).filter((t) =>
        mineFilter === 'all'
            ? true
            : mineFilter === 'favorite'
                ? t.is_favorite
                : mineFilter === 'personal'
                    ? t.vocabulary.owner_id !== null
                    : mineFilter === 'mastered'
                        ? t.status === 'mastered'
                        : t.status !== 'mastered',
    );

    return (
        <div className="space-y-5">
            <PageHeader
                title="Từ điển Anh–Việt"
                description="Tra từ theo tiếng Anh hoặc tiếng Việt, xem phiên âm, nghĩa, định nghĩa và ví dụ; lưu từ để học và ôn tập."
                actions={
                    <Button onClick={() => setEditing({})}>
                        <Plus className="h-4 w-4" aria-hidden /> Thêm từ
                    </Button>
                }
            />
            {tab === 'browse' && words.length > 0 && <SaveOfflineButton item={{ id: `catalog-${level || 'all'}-${topic || 'all'}-${query.trim().slice(0,80)}`, kind: 'vocabulary', title: `Từ vựng ${level || 'mọi trình độ'} · ${TOPIC_LABEL[topic] || 'mọi chủ đề'}${query ? ` · ${query}` : ''}`, words: words.map((w) => ({ word: w.word, meaning: w.meaning_vi, example: w.example_en ?? '' })) }} />}
            <Tabs
                label="Chức năng từ vựng"
                panelId="vocab-panel"
                value={tab}
                onChange={setTab}
                className="w-fit max-w-full"
                items={[
                    { value: 'browse', label: 'Khám phá' },
                    { value: 'mine', label: 'Sổ từ', badge: tracked.data ? <Badge>{tracked.data.length}</Badge> : undefined },
                    { value: 'review', label: 'Ôn tập', badge: dueCount > 0 ? <Badge tone="warning">{dueCount}</Badge> : undefined },
                    { value: 'typing', label: 'Gõ từ' },
                    { value: 'quiz', label: 'Quiz' },
                ]}
            />

            <TabPanel id="vocab-panel" value={tab}>
            {tab === 'browse' && (
                <Card>
                    <div className="flex flex-col gap-2 border-b border-border p-4 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
                            <label htmlFor="v-search" className="sr-only">
                                Tìm từ
                            </label>
                            <Input id="v-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm từ, nghĩa tiếng Việt hoặc ví dụ…" className="pl-9" />
                        </div>
                        <Select aria-label="Trình độ" value={level} onChange={(e) => setLevel(e.target.value)} className="sm:w-36">
                            <option value="">Mọi trình độ</option>
                            {LEVELS.map((l) => (
                                <option key={l}>{l}</option>
                            ))}
                        </Select>
                        <Select aria-label="Chủ đề" value={topic} onChange={(e) => setTopic(e.target.value)} className="sm:w-48">
                            <option value="">Mọi chủ đề</option>
                            {Object.entries(TOPIC_LABEL).map(([k, v]) => (
                                <option key={k} value={k}>
                                    {v}
                                </option>
                            ))}
                        </Select>
                    </div>
                    {catalog.isLoading ? (
                        <div className="space-y-2 p-4">
                            {[0, 1, 2, 3].map((i) => (
                                <Skeleton key={i} className="h-16 w-full" />
                            ))}
                        </div>
                    ) : catalog.isError && !catalog.data ? (
                        <ErrorState message={errorMessage(catalog.error)} onRetry={() => void catalog.refetch()} />
                    ) : words.length === 0 ? (
                        <EmptyState title="Không tìm thấy từ nào" description="Thử bỏ bớt bộ lọc, hoặc tự thêm từ của bạn." />
                    ) : (
                        <>
                            <p className="px-4 pt-3 text-xs text-muted" role="status">
                                {words.length < total ? `Đang hiện ${words.length} / ${total}` : total} mục từ{query.trim() ? ` phù hợp với “${query.trim()}”` : ''}
                            </p>
                            <ul className="grid gap-4 p-4 lg:grid-cols-2">
                                {words.map((w) => {
                                    const t = trackedMap.get(w.id);
                                    return (
                                        <WordRow
                                            key={w.id}
                                            word={w}
                                            tracked={t}
                                            actions={
                                                t ? (
                                                    <Button variant="ghost" size="sm" onClick={() => void notify(m.untrack.mutateAsync(w.id), 'Đã bỏ khỏi sổ từ.')}>
                                                        <BookmarkCheck className="h-4 w-4 text-success" aria-hidden /> Đã lưu
                                                    </Button>
                                                ) : (
                                                    <Button variant="soft" size="sm" onClick={() => void notify(m.track.mutateAsync(w.id), `Đã thêm “${w.word}”.`)}>
                                                        <BookmarkPlus className="h-4 w-4" aria-hidden /> Học từ này
                                                    </Button>
                                                )
                                            }
                                        />
                                    );
                                })}
                            </ul>
                            {catalog.hasNextPage && (
                                <div className="flex flex-col items-center gap-2 border-t border-border p-4">
                                    {catalog.isFetchNextPageError && <p className="text-sm text-danger">{errorMessage(catalog.error)}</p>}
                                    <Button variant="outline" loading={catalog.isFetchingNextPage} onClick={() => void catalog.fetchNextPage()}>
                                        Xem thêm từ
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </Card>
            )}

            {tab === 'mine' && (
                <Card>
                    <div className="border-b border-border p-4">
                        <Tabs
                            label="Lọc sổ từ"
                            value={mineFilter}
                            onChange={setMineFilter}
                            items={[
                                { value: 'all', label: 'Tất cả' },
                                { value: 'favorite', label: 'Yêu thích' },
                                { value: 'learning', label: 'Đang học' },
                                { value: 'mastered', label: 'Đã thuộc' },
                                { value: 'personal', label: 'Từ tôi thêm' },
                            ]}
                        />
                    </div>
                    {tracked.isLoading ? (
                        <div className="space-y-2 p-4">
                            <Skeleton className="h-16 w-full" />
                            <Skeleton className="h-16 w-full" />
                        </div>
                    ) : tracked.isError ? (
                        <ErrorState message={errorMessage(tracked.error)} onRetry={() => void tracked.refetch()} />
                    ) : mine.length === 0 ? (
                        <EmptyState title="Sổ từ trống" description="Thêm từ từ tab Khám phá, bài đọc, báo cáo luyện nói — hoặc tự thêm." action={<Button variant="outline" onClick={() => setTab('browse')}>Khám phá từ</Button>} />
                    ) : (
                        <ul className="grid gap-4 p-4 lg:grid-cols-2">
                            {mine.map((t) => (
                                <WordRow
                                    key={t.vocabulary_id}
                                    word={t.vocabulary}
                                    tracked={t}
                                    actions={
                                        <>
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                aria-label={t.is_favorite ? 'Bỏ yêu thích' : 'Yêu thích'}
                                                aria-pressed={t.is_favorite}
                                                onClick={() => void m.toggleFavorite.mutateAsync({ vocabularyId: t.vocabulary_id, value: !t.is_favorite }).catch((e) => toast.error(errorMessage(e)))}
                                            >
                                                <Star className={cn('h-4 w-4', t.is_favorite && 'fill-warning text-warning')} />
                                            </Button>
                                            {t.vocabulary.owner_id ? (
                                                <>
                                                    <Button variant="ghost" size="icon-sm" aria-label="Sửa" onClick={() => setEditing(t.vocabulary)}>
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon-sm" aria-label="Xóa từ" onClick={() => setDeleting(t.vocabulary)}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </>
                                            ) : (
                                                <Button variant="ghost" size="icon-sm" aria-label="Bỏ khỏi sổ từ" onClick={() => void notify(m.untrack.mutateAsync(t.vocabulary_id), 'Đã bỏ khỏi sổ từ.')}>
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </>
                                    }
                                />
                            ))}
                        </ul>
                    )}
                </Card>
            )}

            {tab === 'review' && (
                <Card className="p-5">
                    {tracked.isLoading ? (
                        <Skeleton className="h-64 w-full" />
                    ) : tracked.isError && !tracked.data ? (
                        <ErrorState message={errorMessage(tracked.error)} onRetry={() => void tracked.refetch()} />
                    ) : (
                        <ReviewDeck words={tracked.data ?? []} />
                    )}
                </Card>
            )}

            {tab === 'typing' && (
                <Card className="p-5">
                    {tracked.isLoading || (tracked.data?.length === 0 && levelCatalog.isLoading) ? (
                        <Skeleton className="h-64 w-full" />
                    ) : tracked.isError && !tracked.data ? (
                        <ErrorState message={errorMessage(tracked.error)} onRetry={() => void tracked.refetch()} />
                    ) : tracked.data?.length === 0 && levelCatalog.isError && !levelCatalog.data ? (
                        <ErrorState message={errorMessage(levelCatalog.error)} onRetry={() => void levelCatalog.refetch()} />
                    ) : (
                        <TypingPractice tracked={tracked.data ?? []} catalog={levelCatalog.data ?? []} />
                    )}
                    {tracked.data?.length === 0 && <p className="mt-4 text-center text-xs text-muted">Sổ từ của bạn đang trống nên bài này dùng từ ở trình độ {learner.level}.</p>}
                </Card>
            )}

            {tab === 'quiz' && (
                <Card className="p-5">
                    {tracked.isLoading || levelCatalog.isLoading ? (
                        <Skeleton className="h-64 w-full" />
                    ) : tracked.isError && !tracked.data ? (
                        <ErrorState message={errorMessage(tracked.error)} onRetry={() => void tracked.refetch()} />
                    ) : <VocabQuiz tracked={tracked.data ?? []} catalog={levelCatalog.data ?? []} />}
                    {(tracked.data?.length ?? 0) < 4 && <p className="mt-4 text-center text-xs text-muted">Quiz đang dùng từ ở trình độ {learner.level} vì sổ từ của bạn còn ít hơn 4 từ.</p>}
                </Card>
            )}
            </TabPanel>

            <WordFormDialog
                open={editing !== null}
                initial={editing ?? undefined}
                onClose={() => setEditing(null)}
                saving={m.createWord.isPending || m.updateWord.isPending}
                onSubmit={async (values) => {
                    try {
                        if (editing?.id) {
                            // The form has no field for the example's translation or the topic: keep them.
                            await m.updateWord.mutateAsync({ id: editing.id, ...toWordInput(values), topic: editing.topic ?? 'personal', example_vi: values.example_en === (editing.example_en ?? '') ? editing.example_vi ?? null : null });
                            toast.success('Đã cập nhật từ.');
                        } else {
                            await m.createWord.mutateAsync(toWordInput(values));
                            toast.success(`Đã thêm “${values.word}” vào sổ từ.`);
                        }
                        setEditing(null);
                    } catch (error) {
                        toast.error(errorMessage(error));
                    }
                }}
            />
            <ConfirmDialog
                open={deleting !== null}
                onClose={() => setDeleting(null)}
                title="Xóa từ này?"
                description={`“${deleting?.word}” và lịch sử ôn tập của nó sẽ bị xóa.`}
                confirmLabel="Xóa"
                danger
                loading={m.deleteWord.isPending}
                onConfirm={() => {
                    if (!deleting) return;
                    void notify(m.deleteWord.mutateAsync(deleting.id), 'Đã xóa từ.').then(() => setDeleting(null));
                }}
            />
        </div>
    );
}
