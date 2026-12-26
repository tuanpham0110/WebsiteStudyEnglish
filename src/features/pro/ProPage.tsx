import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, Clock, Crown, ReceiptText, Scale, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { Alert, Badge, ErrorState, Skeleton } from '@/components/ui/feedback';
import { CopyButton } from '@/components/common/CopyButton';
import { useAppConfig } from '@/hooks/useUserData';
import { errorMessage } from '@/lib/api';
import { cn } from '@/lib/cn';
import { vietQrPayload } from '@/lib/vietqr';
import { formatVnd, MONTH_OPTIONS, useBillingSettings, useMyOrders, useMyPlan, useOrderMutations, type BillingSettings, type PaymentOrder } from './api';

const dateFmt = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
const STATUS: Record<PaymentOrder['status'], { label: string; tone: 'warning' | 'success' | 'neutral' | 'danger' }> = {
    pending: { label: 'Chờ xác nhận', tone: 'warning' },
    paid: { label: 'Đã kích hoạt', tone: 'success' },
    cancelled: { label: 'Đã hủy', tone: 'neutral' },
    expired: { label: 'Hết hạn', tone: 'danger' },
};

function QrImage({ payload }: { payload: string }) {
    const [src, setSrc] = useState('');
    useEffect(() => {
        let active = true;
        void QRCode.toDataURL(payload, { errorCorrectionLevel: 'M', margin: 2, width: 240 }).then((url) => active && setSrc(url));
        return () => {
            active = false;
        };
    }, [payload]);
    return src ? <img src={src} alt="Mã VietQR để chuyển khoản" width={240} height={240} className="rounded-lg border border-border bg-white" /> : <Skeleton className="h-60 w-60" />;
}

function Row({ label, value, copy }: { label: string; value: string; copy?: boolean }) {
    return (
        <div className="flex items-center justify-between gap-3 py-1.5">
            <span className="text-sm text-muted">{label}</span>
            <span className="flex items-center gap-1 text-right font-medium">
                {value}
                {copy && <CopyButton text={value} label={`Sao chép ${label.toLowerCase()}`} />}
            </span>
        </div>
    );
}

function PayOrder({ order, billing }: { order: PaymentOrder; billing: BillingSettings }) {
    const { reportSent, cancel } = useOrderMutations();
    let payload = '';
    let qrError = '';
    try {
        payload = vietQrPayload({ bin: billing.bank_bin ?? '', accountNumber: billing.account_number ?? '', amount: order.amount_vnd, message: order.code });
    } catch (error) {
        qrError = errorMessage(error);
    }
    return (
        <Card data-testid="pay-order">
            <CardHeader title={`Thanh toán đơn ${order.code}`} description={`Gói Pro ${order.months} tháng · hết hạn thanh toán ${dateFmt.format(new Date(order.expires_at))}`} />
            <CardBody className="grid gap-6 md:grid-cols-[auto_1fr]">
                <div className="flex flex-col items-center gap-2">
                    {payload ? <QrImage payload={payload} /> : <Alert tone="warning">{qrError}</Alert>}
                    <p className="max-w-60 text-center text-xs text-muted">Quét bằng ứng dụng ngân hàng (VietQR). Kiểm tra tên người nhận trước khi xác nhận.</p>
                </div>
                <div>
                    <div className="divide-y divide-border">
                        <Row label="Ngân hàng" value={billing.bank_name ?? billing.bank_bin ?? ''} />
                        <Row label="Số tài khoản" value={billing.account_number ?? ''} copy />
                        <Row label="Chủ tài khoản" value={billing.account_name ?? ''} />
                        <Row label="Số tiền" value={formatVnd(order.amount_vnd)} />
                        <Row label="Nội dung" value={order.code} copy />
                    </div>
                    <Alert tone="warning" className="mt-4" title="Ghi đúng nội dung chuyển khoản">
                        Nội dung <strong>{order.code}</strong> giúp quản trị viên nhận ra khoản thanh toán của bạn. Gói Pro được kích hoạt sau khi quản trị viên đối chiếu sao kê (không
                        tự động).
                    </Alert>
                    <div className="mt-4 flex flex-wrap gap-2">
                        {order.user_reported_at ? (
                            <Badge tone="primary">
                                <Clock className="h-3.5 w-3.5" aria-hidden /> Đã báo chuyển khoản lúc {dateFmt.format(new Date(order.user_reported_at))}
                            </Badge>
                        ) : (
                            <Button loading={reportSent.isPending} onClick={() => reportSent.mutate(order.id, { onSuccess: () => toast.success('Đã báo cho quản trị viên.'), onError: (e) => toast.error(errorMessage(e)) })}>
                                Tôi đã chuyển khoản
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            loading={cancel.isPending}
                            onClick={() =>
                                cancel.mutate(order.id, {
                                    onSuccess: () => toast.success('Đã hủy đơn.'),
                                    onError: (e) => toast.error(errorMessage(e)),
                                })
                            }
                        >
                            Hủy đơn
                        </Button>
                    </div>
                    {billing.support_contact && <p className="mt-3 text-sm text-muted">Hỗ trợ thanh toán: {billing.support_contact}</p>}
                </div>
            </CardBody>
        </Card>
    );
}

export default function ProPage() {
    const plan = useMyPlan();
    const billing = useBillingSettings();
    const orders = useMyOrders();
    const config = useAppConfig();
    const { create } = useOrderMutations();
    const [months, setMonths] = useState<number>(1);

    if (plan.isError) return <ErrorState message={errorMessage(plan.error)} onRetry={() => void plan.refetch()} />;
    const price = billing.data?.price_vnd_month ?? 0;
    const pending = (orders.data ?? []).filter((o) => o.status === 'pending');
    const limits = config.data?.planLimits;
    const isPro = plan.data?.plan === 'pro';

    const rows: [string, (q: NonNullable<typeof limits>['free']) => string][] = [
        ['AI Chat & luyện nói dự phòng / ngày', (q) => `${q.chatPerDay} lượt`],
        ['Dịch, giải thích, viết lại / ngày', (q) => `${q.assistPerDay} lượt`],
        ['Chấm bài viết & báo cáo / ngày', (q) => `${q.evalPerDay} lượt`],
        ['Luyện nói realtime / ngày', (q) => `${Math.round(q.voiceSecondsPerDay / 60)} phút`],
    ];

    return (
        <div className="space-y-6">
            <PageHeader title="Gói Pro" description="Tăng hạn mức luyện tập với AI mỗi ngày. Thanh toán bằng chuyển khoản ngân hàng, không tự gia hạn." />

            <Card>
                <CardBody className="flex flex-wrap items-center gap-4">
                    <span data-tone="5" className={cn('rounded-2xl p-3 shadow-card', isPro ? 'tone-cover' : 'bg-primary-soft text-primary')}>
                        <Crown className="h-7 w-7" aria-hidden />
                    </span>
                    <div className="flex-1">
                        {plan.isLoading ? (
                            <Skeleton className="h-6 w-48" />
                        ) : isPro ? (
                            <>
                                <p className="font-semibold">Bạn đang dùng gói Pro</p>
                                <p className="text-sm text-muted">Hiệu lực đến {dateFmt.format(new Date(plan.data!.current_period_end!))}. Mua thêm sẽ cộng nối tiếp thời hạn.</p>
                            </>
                        ) : (
                            <>
                                <p className="font-semibold">Bạn đang dùng gói Miễn phí</p>
                                <p className="text-sm text-muted">Mọi tính năng đều dùng được; gói Pro chỉ nâng hạn mức hằng ngày và số bản ghi giọng nói đồng bộ.</p>
                            </>
                        )}
                    </div>
                </CardBody>
            </Card>

            <Card>
                <CardHeader icon={<Scale className="h-4 w-4" />} title="So sánh hạn mức" />
                <CardBody className="overflow-x-auto">
                    {config.isError ? (
                        <Alert tone="warning">{errorMessage(config.error)}</Alert>
                    ) : !limits ? (
                        <Skeleton className="h-32 w-full" />
                    ) : (
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-muted">
                                    <th className="py-2 font-medium">Hạng mục</th>
                                    <th className="py-2 font-medium">Miễn phí</th>
                                    <th className="rounded-t-lg bg-primary px-3 py-2 font-bold text-primary-fg">Pro</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {rows.map(([label, fmt]) => (
                                    <tr key={label}>
                                        <td className="py-2">{label}</td>
                                        <td className="tabular py-2">{fmt(limits.free)}</td>
                                        <td className="tabular bg-primary-soft px-3 py-2 font-bold text-primary">{fmt(limits.pro)}</td>
                                    </tr>
                                ))}
                                <tr>
                                    <td className="py-2">Bản ghi giọng nói đồng bộ giữa thiết bị</td>
                                    <td className="py-2">20</td>
                                    <td className="bg-primary-soft px-3 py-2 font-bold text-primary">60</td>
                                </tr>
                            </tbody>
                        </table>
                    )}
                    <p className="mt-3 text-xs text-muted">
                        Hạn mức Pro vẫn nằm trong tổng hạn mức AI miễn phí của cả hệ thống. Khi hệ thống dùng hết hạn mức trong ngày hoặc nhà cung cấp AI giới hạn yêu cầu, tính năng AI
                        tạm dừng với mọi gói cho đến ngày hôm sau; ứng dụng không chuyển sang dịch vụ AI trả phí.
                    </p>
                </CardBody>
            </Card>

            {pending.length > 0 && billing.data && pending.map((o) => <PayOrder key={o.id} order={o} billing={billing.data!} />)}

            <Card>
                <CardHeader icon={<ShoppingBag className="h-4 w-4" />} title="Mua gói Pro" description={billing.data?.enabled ? `${formatVnd(price)} / tháng` : undefined} />
                <CardBody className="space-y-4">
                    {billing.isLoading ? (
                        <Skeleton className="h-20 w-full" />
                    ) : !billing.data?.enabled ? (
                        <Alert tone="primary">Gói Pro chưa mở đăng ký. Quản trị viên cần cấu hình tài khoản nhận tiền trước.</Alert>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Số tháng">
                                {MONTH_OPTIONS.map((m) => (
                                    <button
                                        key={m}
                                        type="button"
                                        role="radio"
                                        aria-checked={months === m}
                                        onClick={() => setMonths(m)}
                                        className={cn('rounded-xl border-2 px-3 py-3 text-left transition-[background-color,border-color,translate] hover:-translate-y-0.5', months === m ? 'border-primary bg-primary-soft' : 'border-border hover:bg-surface-2')}
                                    >
                                        <span className="block font-semibold">{m} tháng</span>
                                        <span className="tabular text-sm text-muted">{formatVnd(price * m)}</span>
                                    </button>
                                ))}
                            </div>
                            <Button
                                loading={create.isPending}
                                onClick={() =>
                                    create.mutate(months, {
                                        onSuccess: () => toast.success('Đã tạo đơn. Hãy chuyển khoản theo hướng dẫn.'),
                                        onError: (e) => toast.error(errorMessage(e)),
                                    })
                                }
                            >
                                Tạo đơn {formatVnd(price * months)}
                            </Button>
                            <p className="text-xs text-muted">
                                Đơn chờ thanh toán giữ trong 3 ngày. Không tự động gia hạn. Liên hệ quản trị viên nếu cần hỗ trợ hoặc hoàn tiền{billing.data.support_contact ? ` (${billing.data.support_contact})` : ''}.
                            </p>
                        </>
                    )}
                </CardBody>
            </Card>

            <Card>
                <CardHeader icon={<ReceiptText className="h-4 w-4" />} title="Lịch sử đơn hàng" />
                <CardBody>
                    {!orders.data ? (
                        <Skeleton className="h-16 w-full" />
                    ) : orders.data.length === 0 ? (
                        <p className="text-sm text-muted">Chưa có đơn hàng.</p>
                    ) : (
                        <ul className="divide-y divide-border text-sm">
                            {orders.data.map((o) => (
                                <li key={o.id} className="flex flex-wrap items-center gap-3 py-2">
                                    <span className="font-mono">{o.code}</span>
                                    <span className="text-muted">{dateFmt.format(new Date(o.created_at))}</span>
                                    <span className="flex-1">
                                        {o.months} tháng · {o.source === 'admin_grant' ? 'Quản trị viên tặng' : formatVnd(o.amount_vnd)}
                                    </span>
                                    <Badge tone={STATUS[o.status].tone}>
                                        {o.status === 'paid' && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}
                                        {STATUS[o.status].label}
                                    </Badge>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardBody>
            </Card>
        </div>
    );
}
