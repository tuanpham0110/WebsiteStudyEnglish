import { useEffect, useState } from 'react';
import { BellRing, Brain, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Alert } from '@/components/ui/feedback';
import { Select, Switch } from '@/components/ui/form';
import { useAppConfig, useProfile, useUpdateProfile, useUpdateSettings, type UserSettings } from '@/hooks/useUserData';
import { api, errorMessage } from '@/lib/api';
import { currentSubscription, disablePush, enablePush, pushSupport } from '@/lib/push';
import { useAuth } from '@/providers/AuthProvider';

const RETENTION = [
    { value: 0.8, label: '80% — ít lượt ôn nhất' },
    { value: 0.85, label: '85%' },
    { value: 0.9, label: '90% — khuyến nghị' },
    { value: 0.95, label: '95% — nhớ chắc, nhiều lượt ôn hơn' },
];

export function ReviewSettings({ settings }: { settings: UserSettings }) {
    const update = useUpdateSettings();
    return (
        <Card>
            <CardHeader icon={<Brain className="h-4 w-4" />} title="Lịch ôn từ vựng (FSRS)" description="Thuật toán FSRS ước lượng thời điểm bạn sắp quên từng từ và xếp lịch ôn ngay trước lúc đó." />
            <CardBody className="space-y-2">
                <label htmlFor="retention" className="block text-sm font-medium text-fg-2">
                    Tỉ lệ nhớ mục tiêu
                </label>
                <Select
                    id="retention"
                    className="sm:w-80"
                    value={String(settings.desired_retention)}
                    onChange={(e) => update.mutate({ desired_retention: Number(e.target.value) }, { onSuccess: () => toast.success('Đã lưu.'), onError: (err) => toast.error(errorMessage(err)) })}
                >
                    {RETENTION.map((r) => (
                        <option key={r.value} value={String(r.value)}>
                            {r.label}
                        </option>
                    ))}
                </Select>
                <p className="text-xs text-muted">Áp dụng từ lần ôn tiếp theo. Mục tiêu cao hơn nghĩa là khoảng cách giữa các lần ôn ngắn hơn.</p>
            </CardBody>
        </Card>
    );
}

export function ReminderSettings({ settings }: { settings: UserSettings }) {
    const { user } = useAuth();
    const config = useAppConfig();
    const update = useUpdateSettings();
    const [subscribed, setSubscribed] = useState<boolean | null>(null);
    const [busy, setBusy] = useState(false);
    const support = pushSupport();
    const publicKey = config.data?.pushPublicKey ?? null;

    useEffect(() => {
        void currentSubscription()
            .then((s) => setSubscribed(Boolean(s)))
            .catch(() => setSubscribed(false));
    }, []);

    const toggle = async (on: boolean) => {
        if (!user) return;
        setBusy(true);
        try {
            if (on) {
                if (!publicKey) throw new Error('Máy chủ chưa cấu hình thông báo đẩy.');
                await enablePush(user.id, publicKey);
                await update.mutateAsync({ reminder_enabled: true });
                setSubscribed(true);
                toast.success('Đã bật nhắc học trên thiết bị này.');
            } else {
                await disablePush(user.id);
                setSubscribed(false);
                toast.success('Đã tắt thông báo trên thiết bị này.');
            }
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setBusy(false);
        }
    };

    const test = async () => {
        try {
            const r = await api<{ sent: number; delivered: number }>('/api/push/test', { method: 'POST', body: {} });
            if (r.delivered > 0) toast.success('Đã gửi thông báo thử.');
            else toast.error('Dịch vụ thông báo của trình duyệt từ chối. Hãy tắt rồi bật lại thông báo.');
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    return (
        <Card>
            <CardHeader icon={<BellRing className="h-4 w-4" />} title="Nhắc học" description="Nhận thông báo vào giờ bạn chọn nếu hôm đó bạn chưa học. Không gửi nếu bạn đã học trong ngày." />
            <CardBody className="space-y-4">
                {support === 'ios-needs-install' ? (
                    <Alert tone="primary">Trên iPhone/iPad (iOS 16.4+), hãy thêm EnglishAI vào Màn hình chính (Chia sẻ → Thêm vào MH chính) rồi mở từ biểu tượng để bật thông báo.</Alert>
                ) : support !== 'supported' ? (
                    <Alert tone="warning">Trình duyệt này không hỗ trợ thông báo đẩy hoặc trang không chạy qua HTTPS.</Alert>
                ) : config.data && !publicKey ? (
                    <Alert tone="warning">Máy chủ chưa cấu hình thông báo đẩy (khóa VAPID).</Alert>
                ) : (
                    <>
                        <Switch
                            checked={Boolean(subscribed)}
                            disabled={busy || subscribed === null}
                            onChange={(v) => void toggle(v)}
                            label="Thông báo trên thiết bị này"
                            description="Trình duyệt sẽ hỏi quyền hiển thị thông báo."
                        />
                        <Switch
                            checked={settings.reminder_enabled}
                            onChange={(v) =>
                                update.mutate(
                                    { reminder_enabled: v },
                                    {
                                        onSuccess: () => toast.success(v ? 'Đã bật nhắc học mỗi ngày.' : 'Đã tắt nhắc học mỗi ngày.'),
                                        onError: (err) => toast.error(errorMessage(err)),
                                    },
                                )
                            }
                            label="Nhắc học mỗi ngày"
                            description="Áp dụng cho mọi thiết bị đã bật thông báo."
                        />
                        <div className="flex flex-wrap items-center gap-3">
                            <label htmlFor="reminder-hour" className="text-sm text-fg-2">
                                Giờ nhắc ({settings.timezone})
                            </label>
                            <Select
                                id="reminder-hour"
                                className="w-28"
                                value={settings.reminder_hour}
                                onChange={(e) =>
                                    update.mutate(
                                        { reminder_hour: Number(e.target.value) },
                                        {
                                            onSuccess: () => toast.success('Đã lưu giờ nhắc.'),
                                            onError: (err) => toast.error(errorMessage(err)),
                                        },
                                    )
                                }
                            >
                                {Array.from({ length: 24 }, (_, h) => (
                                    <option key={h} value={h}>
                                        {String(h).padStart(2, '0')}:00
                                    </option>
                                ))}
                            </Select>
                            <Button variant="outline" size="sm" disabled={!subscribed} onClick={() => void test()}>
                                Gửi thử
                            </Button>
                        </div>
                    </>
                )}
            </CardBody>
        </Card>
    );
}

export function CommunitySettings() {
    const profile = useProfile();
    const update = useUpdateProfile();
    if (!profile.data) return null;
    return (
        <Card>
            <CardHeader icon={<Trophy className="h-4 w-4" />} title="Cộng đồng" />
            <CardBody>
                <Switch
                    checked={profile.data.leaderboard_opt_in}
                    onChange={(v) =>
                        update.mutate({ leaderboard_opt_in: v }, { onSuccess: () => toast.success(v ? 'Bạn sẽ xuất hiện trên bảng xếp hạng.' : 'Đã ẩn khỏi bảng xếp hạng toàn hệ thống.') })
                    }
                    label="Hiện tên trên bảng xếp hạng toàn hệ thống"
                    description="Chỉ hiển thị tên hiển thị, trình độ và điểm tuần. Bạn bè đã kết bạn luôn thấy điểm của nhau."
                />
            </CardBody>
        </Card>
    );
}
