import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { CalendarDays, Check, Medal, RefreshCw, Trophy, UserMinus, UserPlus, X, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Alert, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Input } from '@/components/ui/form';
import { TabPanel, Tabs } from '@/components/ui/tabs';
import { LevelBadge } from '@/components/common/LevelTile';
import { StatCard } from '@/components/common/StatCard';
import { CopyButton } from '@/components/common/CopyButton';
import { errorMessage } from '@/lib/api';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useFriendMutations, useFriends, useLeaderboard, type FriendPerson } from './api';

type Tab = 'leaderboard' | 'friends';
type Scope = 'global' | 'friends';

const dateFmt = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });

function rankBadge(rank: number) {
    if (rank > 3) return <span className="tabular w-7 text-center text-sm text-muted">{rank}</span>;
    const color = ['text-amber-500', 'text-slate-400', 'text-orange-600'][rank - 1];
    return <Medal className={cn('h-6 w-7', color)} aria-label={`Hạng ${rank}`} />;
}

/** Coloured initial; the same name always gets the same colour. */
function Initial({ name }: { name: string }) {
    const tone = (Array.from(name).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 8) + 1;
    return (
        <span aria-hidden data-tone={tone} className="tone-cover flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold shadow-card">
            {name.slice(0, 1).toUpperCase()}
        </span>
    );
}

function LeaderboardPanel() {
    const [scope, setScope] = useState<Scope>('friends');
    const [week, setWeek] = useState(0);
    const board = useLeaderboard(scope, week);
    const data = board.data;
    const weekEnd = data ? new Date(Date.parse(data.week_end) - 1) : null;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs<Scope>
                    label="Phạm vi bảng xếp hạng"
                    value={scope}
                    onChange={setScope}
                    items={[
                        { value: 'friends', label: 'Bạn bè' },
                        { value: 'global', label: 'Toàn hệ thống' },
                    ]}
                />
                <Tabs<'0' | '1'>
                    label="Tuần"
                    value={String(week) as '0' | '1'}
                    onChange={(v) => setWeek(Number(v))}
                    items={[
                        { value: '0', label: 'Tuần này' },
                        { value: '1', label: 'Tuần trước' },
                    ]}
                />
            </div>

            {data && (
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    <StatCard label="Điểm của bạn" icon={<Zap className="h-4 w-4" />} value={`${formatNumber(data.me.xp)} XP`} />
                    <StatCard label="Hạng của bạn" icon={<Trophy className="h-4 w-4" />} value={data.me.rank ? `#${data.me.rank}` : '—'} />
                    <StatCard label="Tuần" icon={<CalendarDays className="h-4 w-4" />} value={<span className="text-sm sm:text-lg">{dateFmt.format(new Date(data.week_start))} – {weekEnd ? dateFmt.format(weekEnd) : ''}</span>} />
                </div>
            )}

            {scope === 'global' && data && !data.me.opted_in && (
                <Alert tone="primary" title="Bạn đang ẩn trên bảng xếp hạng toàn hệ thống">
                    Bật “Hiện tên trên bảng xếp hạng” trong{' '}
                    <Link to="/app/settings" className="font-medium underline">
                        Cài đặt
                    </Link>{' '}
                    nếu muốn tham gia. Bạn bè luôn thấy điểm của nhau.
                </Alert>
            )}

            <Card>
                <CardBody className="p-0">
                    {board.isError ? (
                        <ErrorState message={errorMessage(board.error)} onRetry={() => void board.refetch()} />
                    ) : !data ? (
                        <Skeleton className="m-5 h-48" />
                    ) : data.entries.length === 0 ? (
                        <EmptyState
                            icon={<Trophy className="h-6 w-6" />}
                            title={scope === 'friends' ? 'Chưa có bạn bè' : 'Chưa có ai trên bảng tuần này'}
                            description={scope === 'friends' ? 'Thêm bạn bằng mã ở tab Bạn bè để cùng thi đua.' : 'Học và bật hiển thị để là người đầu tiên.'}
                        />
                    ) : (
                        <ol className="divide-y divide-border" aria-label="Bảng xếp hạng">
                            {data.entries.map((e, i) => (
                                <li key={`${e.rank}-${i}`} className={cn('flex items-center gap-3 px-4 py-3 sm:px-5', e.is_me && 'bg-primary-soft')}>
                                    {rankBadge(e.rank)}
                                    <Initial name={e.display_name} />
                                    <span className="min-w-0 flex-1 truncate font-medium">
                                        {e.display_name}
                                        {e.is_me && <span className="ml-1 text-sm font-normal text-muted">(bạn)</span>}
                                    </span>
                                    <LevelBadge level={e.level} />
                                    <span className="tabular w-20 text-right font-semibold">{formatNumber(e.xp)} XP</span>
                                </li>
                            ))}
                        </ol>
                    )}
                </CardBody>
            </Card>
            <p className="text-xs text-muted">
                XP mỗi ngày (giờ Việt Nam) = phút học (tối đa 120) + 2 × câu trả lời đúng (tối đa 100) + số lượt ôn từ (tối đa 100). Thời điểm do máy chủ ghi; giới hạn
                theo ngày giúp hạn chế gian lận nhưng không loại trừ hoàn toàn. Tuần bắt đầu thứ Hai.
            </p>
        </div>
    );
}

function PersonRow({ person, children }: { person: FriendPerson; children: React.ReactNode }) {
    return (
        <li className="flex flex-wrap items-center gap-3 py-3">
            <Initial name={person.display_name} />
            <span className="min-w-0 flex-1 truncate font-medium">{person.display_name}</span>
            <LevelBadge level={person.level} />
            <div className="flex gap-2">{children}</div>
        </li>
    );
}

function FriendsPanel() {
    const friends = useFriends();
    const { send, respond, remove, regenerate } = useFriendMutations();
    const [code, setCode] = useState('');
    const [removing, setRemoving] = useState<FriendPerson | null>(null);
    const [params] = useSearchParams();
    const invite = params.get('code');

    const submit = async (event: FormEvent, value = code) => {
        event.preventDefault();
        try {
            const result = await send.mutateAsync(value);
            toast.success(result.status === 'accepted' ? `Bạn và ${result.display_name ?? 'người này'} đã là bạn bè.` : 'Đã gửi lời mời kết bạn.');
            setCode('');
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    if (friends.isError) return <ErrorState message={errorMessage(friends.error)} onRetry={() => void friends.refetch()} />;
    const data = friends.data;
    const inviteLink = data ? `${window.location.origin}/app/community?tab=friends&code=${data.friend_code}` : '';

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            <Card>
                <CardHeader title="Mã bạn bè của bạn" description="Gửi mã hoặc đường dẫn này cho người bạn muốn kết bạn. Không ai tìm được bạn bằng email hay tên." />
                <CardBody className="space-y-3">
                    {data ? (
                        <>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-lg bg-surface-2 px-4 py-2 font-mono text-2xl tracking-[0.2em]" data-testid="friend-code">
                                    {data.friend_code}
                                </span>
                                <CopyButton text={data.friend_code} label="Sao chép mã" />
                                <CopyButton text={inviteLink} label="Sao chép đường dẫn mời" />
                            </div>
                            <Button variant="ghost" size="sm" loading={regenerate.isPending} onClick={() => regenerate.mutate(undefined, { onSuccess: () => toast.success('Đã tạo mã mới. Mã cũ không còn dùng được.'), onError: (e) => toast.error(errorMessage(e)) })}>
                                <RefreshCw className="h-4 w-4" aria-hidden /> Đổi mã
                            </Button>
                        </>
                    ) : (
                        <Skeleton className="h-12 w-60" />
                    )}
                </CardBody>
            </Card>

            <Card>
                <CardHeader title="Thêm bạn" />
                <CardBody className="space-y-3">
                    {invite && data && invite !== data.friend_code && (
                        <Alert tone="primary" title={`Bạn được mời kết bạn bằng mã ${invite}`}>
                            <Button size="sm" className="mt-2" loading={send.isPending} onClick={(e) => void submit(e as unknown as FormEvent, invite)}>
                                <UserPlus className="h-4 w-4" aria-hidden /> Gửi lời mời
                            </Button>
                        </Alert>
                    )}
                    <form className="flex gap-2" onSubmit={(e) => void submit(e)}>
                        <Input
                            aria-label="Mã bạn bè"
                            placeholder="VD: K7M2QXPA"
                            value={code}
                            // No maxLength: pasted codes may contain spaces or dashes that are stripped first.
                            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                            className="font-mono uppercase"
                        />
                        <Button type="submit" disabled={code.length !== 8} loading={send.isPending}>
                            <UserPlus className="h-4 w-4" aria-hidden /> Mời
                        </Button>
                    </form>
                </CardBody>
            </Card>

            <Card className="lg:col-span-2">
                <CardHeader title="Lời mời đang chờ" />
                <CardBody>
                    {!data ? (
                        <Skeleton className="h-16 w-full" />
                    ) : data.incoming.length + data.outgoing.length === 0 ? (
                        <p className="text-sm text-muted">Không có lời mời nào.</p>
                    ) : (
                        <ul className="divide-y divide-border">
                            {data.incoming.map((p) => (
                                <PersonRow key={p.user_id} person={p}>
                                    <Button size="sm" loading={respond.isPending} onClick={() => respond.mutate({ userId: p.user_id, accept: true }, { onError: (e) => toast.error(errorMessage(e)) })}>
                                        <Check className="h-4 w-4" aria-hidden /> Chấp nhận
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => respond.mutate({ userId: p.user_id, accept: false }, { onError: (e) => toast.error(errorMessage(e)) })}>
                                        <X className="h-4 w-4" aria-hidden /> Từ chối
                                    </Button>
                                </PersonRow>
                            ))}
                            {data.outgoing.map((p) => (
                                <PersonRow key={p.user_id} person={p}>
                                    <span className="text-sm text-muted">Đã gửi</span>
                                    <Button size="sm" variant="ghost" onClick={() => remove.mutate(p.user_id, { onError: (e) => toast.error(errorMessage(e)) })}>
                                        Hủy
                                    </Button>
                                </PersonRow>
                            ))}
                        </ul>
                    )}
                </CardBody>
            </Card>

            <Card className="lg:col-span-2">
                <CardHeader title={`Bạn bè${data ? ` (${data.friends.length})` : ''}`} />
                <CardBody>
                    {!data ? (
                        <Skeleton className="h-16 w-full" />
                    ) : data.friends.length === 0 ? (
                        <p className="text-sm text-muted">Chưa có bạn bè. Chia sẻ mã của bạn để bắt đầu.</p>
                    ) : (
                        <ul className="divide-y divide-border">
                            {data.friends.map((p) => (
                                <PersonRow key={p.user_id} person={p}>
                                    <Button size="sm" variant="ghost" aria-label={`Hủy kết bạn với ${p.display_name}`} onClick={() => setRemoving(p)}>
                                        <UserMinus className="h-4 w-4" aria-hidden />
                                    </Button>
                                </PersonRow>
                            ))}
                        </ul>
                    )}
                </CardBody>
            </Card>
            <ConfirmDialog
                open={removing !== null}
                onClose={() => setRemoving(null)}
                title={`Hủy kết bạn với ${removing?.display_name ?? ''}?`}
                danger
                onConfirm={() => {
                    if (removing) remove.mutate(removing.user_id, { onSuccess: () => toast.success('Đã hủy kết bạn.'), onError: (e) => toast.error(errorMessage(e)) });
                    setRemoving(null);
                }}
            />
        </div>
    );
}

export default function CommunityPage() {
    const [params, setParams] = useSearchParams();
    const tab: Tab = params.get('tab') === 'friends' ? 'friends' : 'leaderboard';
    return (
        <div className="space-y-6">
            <PageHeader title="Cộng đồng" description="Thi đua cùng bạn bè bằng điểm học tập hằng tuần. Chỉ tên hiển thị, trình độ và điểm được chia sẻ." />
            <Tabs<Tab>
                label="Cộng đồng"
                panelId="community-panel"
                value={tab}
                onChange={(t) => setParams(t === 'friends' ? { tab: 'friends' } : {}, { replace: true })}
                items={[
                    { value: 'leaderboard', label: 'Bảng xếp hạng' },
                    { value: 'friends', label: 'Bạn bè' },
                ]}
            />
            <TabPanel id="community-panel" value={tab}>
                {tab === 'leaderboard' ? <LeaderboardPanel /> : <FriendsPanel />}
            </TabPanel>
        </div>
    );
}
