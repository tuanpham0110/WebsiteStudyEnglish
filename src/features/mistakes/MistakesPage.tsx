import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { MessageSquareText, SpellCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardBody, PageHeader } from '@/components/ui/card';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { TabPanel, Tabs } from '@/components/ui/tabs';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { errorMessage } from '@/lib/api';
import { correctAnswerText } from '@/lib/answers';
import { formatNumber, formatRelative } from '@/lib/format';
import { useDueMistakes, useMistakeList, useMistakeMutations, useMistakeStats, type MistakeCard } from './api';
import { MistakeReview } from './MistakeReview';

type Tab = 'review' | 'all';
const REVIEW_BATCH = 20;
const STATUS_LABEL: Record<MistakeCard['status'], string> = { learning: 'Đang học', review: 'Đang ôn', mastered: 'Đã thuộc' };

function ReviewTab() {
    const due = useDueMistakes(REVIEW_BATCH);
    const { refresh } = useMistakeMutations();
    const [round, setRound] = useState(0);
    const [finished, setFinished] = useState(false);

    if (due.isLoading) return <Skeleton className="mx-auto h-64 w-full max-w-xl" />;
    if (due.isError) return <ErrorState message={errorMessage(due.error)} onRetry={() => void due.refetch()} />;
    return (
        <div className="space-y-4">
            <MistakeReview key={`${round}-${due.dataUpdatedAt}`} cards={due.data ?? []} onDone={() => setFinished(true)} />
            {finished && (
                <div className="flex justify-center">
                    <Button
                        variant="outline"
                        onClick={async () => {
                            await refresh();
                            setFinished(false);
                            setRound((r) => r + 1);
                        }}
                    >
                        Ôn tiếp các lỗi còn lại
                    </Button>
                </div>
            )}
        </div>
    );
}

function MistakeItem({ card, onRemove, removing }: { card: MistakeCard; onRemove: () => void; removing: boolean }) {
    const c = card.content;
    return (
        <li className="flex items-start gap-3 py-3">
            <span className="mt-0.5 text-muted" aria-hidden>
                {c?.kind === 'exercise' ? <SpellCheck className="h-4 w-4" /> : <MessageSquareText className="h-4 w-4" />}
            </span>
            <div className="min-w-0 flex-1 text-sm">
                {!c ? (
                    <p className="text-muted">Nội dung gốc không còn (bài học đã gỡ hoặc tin nhắn đã xóa).</p>
                ) : c.kind === 'chat' ? (
                    <>
                        <p className="text-fg-2 line-through decoration-danger/60">{c.original}</p>
                        <p className="font-medium text-success">{c.corrected}</p>
                    </>
                ) : (
                    <>
                        <p className="font-medium">{c.exercise.prompt}</p>
                        <p className="text-success">Đáp án: {correctAnswerText(c.exercise)}</p>
                    </>
                )}
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <Badge tone={card.status === 'mastered' ? 'success' : undefined}>{STATUS_LABEL[card.status]}</Badge>
                    {c?.kind === 'chat' ? 'Từ AI Chat' : c?.lessonTitle ? `Bài: ${c.lessonTitle}` : 'Bài tập'}
                    <span>· ôn {Date.parse(card.due_at) <= Date.now() ? 'ngay' : formatRelative(card.due_at)}</span>
                </p>
            </div>
            <Button variant="ghost" size="icon" aria-label="Xóa khỏi sổ lỗi" disabled={removing} onClick={onRemove}>
                <Trash2 className="h-4 w-4" aria-hidden />
            </Button>
        </li>
    );
}

function AllTab() {
    const list = useMistakeList();
    const { remove } = useMistakeMutations();
    const cards = list.data?.pages.flat() ?? [];
    if (list.isLoading) return <Skeleton className="h-48 w-full" />;
    if (list.isError && !list.data) return <ErrorState message={errorMessage(list.error)} onRetry={() => void list.refetch()} />;
    if (cards.length === 0) {
        return <EmptyState title="Sổ lỗi đang trống" description="Bật “Tự sửa lỗi” trong AI Chat hoặc làm bài tập ngữ pháp: câu sai sẽ được lưu ở đây để ôn lại." />;
    }
    return (
        <Card>
            <CardBody className="py-2">
                <ul className="divide-y divide-border">
                    {cards.map((card) => (
                        <MistakeItem
                            key={card.id}
                            card={card}
                            removing={remove.isPending && remove.variables === card.id}
                            onRemove={() => remove.mutate(card.id, { onSuccess: () => toast.success('Đã xóa khỏi sổ lỗi.'), onError: (e) => toast.error(errorMessage(e)) })}
                        />
                    ))}
                </ul>
                {list.hasNextPage && (
                    <div className="flex justify-center py-3">
                        <Button variant="outline" loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
                            Xem thêm
                        </Button>
                    </div>
                )}
            </CardBody>
        </Card>
    );
}

export default function MistakesPage() {
    const [params, setParams] = useSearchParams();
    const tab: Tab = params.get('tab') === 'all' ? 'all' : 'review';
    const stats = useMistakeStats();
    useStudyTimer('grammar', { refId: 'mistakes', enabled: tab === 'review' });
    const s = stats.data;

    return (
        <div className="space-y-5">
            <PageHeader
                title="Sổ lỗi sai"
                description="Mỗi câu AI sửa cho bạn trong chat và mỗi câu bài tập bạn làm sai được lưu ở đây, rồi nhắc ôn lại đúng lúc theo lịch lặp lại ngắt quãng."
            />
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {[
                    { label: 'Đến hạn ôn', value: s?.due },
                    { label: 'Tổng số lỗi', value: s?.total },
                    { label: 'Đã thuộc', value: s?.mastered },
                ].map((item) => (
                    <Card key={item.label}>
                        <CardBody className="px-3 py-3 sm:px-5 sm:py-4">
                            <p className="text-xs text-muted">{item.label}</p>
                            {stats.isLoading ? <Skeleton className="mt-1 h-7 w-12" /> : <p className="tabular text-lg font-semibold sm:text-2xl">{item.value === undefined ? '—' : formatNumber(item.value)}</p>}
                        </CardBody>
                    </Card>
                ))}
            </div>
            {s && s.total >= 2000 && <p className="text-sm text-warning">Sổ lỗi đã đủ 2000 mục nên lỗi mới tạm thời không được thêm. Hãy xóa bớt các lỗi đã thuộc.</p>}
            <Tabs
                label="Sổ lỗi sai"
                panelId="mistakes-panel"
                value={tab}
                onChange={(t) => setParams(t === 'review' ? {} : { tab: t }, { replace: true })}
                className="w-fit max-w-full"
                items={[
                    { value: 'review', label: 'Ôn tập', badge: s?.due ? <Badge tone="warning">{s.due}</Badge> : undefined },
                    { value: 'all', label: 'Tất cả lỗi' },
                ]}
            />
            <TabPanel id="mistakes-panel" value={tab}>
                {tab === 'review' ? <ReviewTab /> : <AllTab />}
            </TabPanel>
        </div>
    );
}
