import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Alert, Badge, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Field, Input, Select, Switch } from '@/components/ui/form';
import { Tabs } from '@/components/ui/tabs';
import { errorMessage } from '@/lib/api';
import { db, unwrap } from '@/lib/supabase';
import { VIETQR_BANKS, vietQrPayload } from '@/lib/vietqr';
import { formatVnd, MONTH_OPTIONS, useBillingSettings, type BillingSettings } from '@/features/pro/api';

type AdminOrder = {
    id: string;
    code: string;
    months: number;
    amount_vnd: number;
    source: 'transfer' | 'admin_grant';
    status: 'pending' | 'paid' | 'cancelled' | 'expired';
    user_reported_at: string | null;
    created_at: string;
    expires_at: string;
    display_name: string;
    user_ref: string;
    admin_note: string | null;
};
type Overview = {
    orders: AdminOrder[];
    subscriptions: { user_id: string; display_name: string; user_ref: string; current_period_end: string }[];
    revenue_30d_vnd: number;
};

const dateFmt = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

const ORDER_STATUS_LABEL: Record<AdminOrder['status'], { label: string; tone: 'warning' | 'success' | 'neutral' | 'danger' }> = {
    pending: { label: 'Chờ xác nhận', tone: 'warning' },
    paid: { label: 'Đã kích hoạt', tone: 'success' },
    cancelled: { label: 'Đã hủy', tone: 'neutral' },
    expired: { label: 'Hết hạn', tone: 'danger' },
};

/** VietQR account names: upper case ASCII without Vietnamese diacritics. */
export function toAccountName(value: string) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toUpperCase()
        .replace(/[^A-Z0-9 ]/g, '')
        .replace(/\s+/g, ' ')
        .slice(0, 50);
}

function SettingsForm({ settings }: { settings: BillingSettings }) {
    const qc = useQueryClient();
    const [form, setForm] = useState(settings);
    const [preview, setPreview] = useState('');
    useEffect(() => setForm(settings), [settings]);
    const save = useMutation({
        mutationFn: async (patch: BillingSettings) => {
            unwrap(
                await db()
                    .from('billing_settings')
                    .update({
                        enabled: patch.enabled,
                        price_vnd_month: patch.price_vnd_month,
                        bank_bin: patch.bank_bin || null,
                        bank_name: patch.bank_name || null,
                        account_number: patch.account_number || null,
                        account_name: patch.account_name?.trim() || null,
                        support_contact: patch.support_contact?.trim() || null,
                    })
                    .eq('id', true),
            );
        },
        onSuccess: () => {
            toast.success('Đã lưu cấu hình thanh toán.');
            void qc.invalidateQueries({ queryKey: ['billing-settings'] });
        },
        onError: (e) => toast.error(errorMessage(e)),
    });
    const set = <K extends keyof BillingSettings>(key: K, value: BillingSettings[K]) => setForm((f) => ({ ...f, [key]: value }));
    const trimmedName = form.account_name?.trim() ?? '';
    const complete = Boolean(form.bank_bin && form.account_number && trimmedName.length >= 2);

    const testQr = async () => {
        try {
            setPreview(await QRCode.toDataURL(vietQrPayload({ bin: form.bank_bin ?? '', accountNumber: form.account_number ?? '', amount: 1000, message: 'EAI TEST' }), { width: 200, margin: 2 }));
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (form.enabled && !complete) {
            toast.error('Cần đủ ngân hàng, số tài khoản và tên chủ tài khoản trước khi mở bán.');
            return;
        }
        save.mutate(form);
    };

    return (
        <form className="space-y-4" onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Ngân hàng nhận tiền">
                    {(p) => (
                        <Select
                            {...p}
                            value={form.bank_bin ?? ''}
                            onChange={(e) => {
                                const bank = VIETQR_BANKS.find((b) => b.bin === e.target.value);
                                setForm((f) => ({ ...f, bank_bin: bank?.bin ?? null, bank_name: bank?.name ?? null }));
                            }}
                        >
                            <option value="">Chọn ngân hàng</option>
                            {VIETQR_BANKS.map((b) => (
                                <option key={b.bin} value={b.bin}>
                                    {b.name} ({b.bin})
                                </option>
                            ))}
                        </Select>
                    )}
                </Field>
                <Field label="Số tài khoản">
                    {(p) => <Input {...p} inputMode="numeric" value={form.account_number ?? ''} maxLength={19} onChange={(e) => set('account_number', e.target.value.replace(/[^0-9A-Za-z]/g, ''))} />}
                </Field>
                <Field label="Tên chủ tài khoản" hint="Viết hoa, không dấu — đúng như trên ứng dụng ngân hàng.">
                    {(p) => <Input {...p} value={form.account_name ?? ''} onChange={(e) => set('account_name', toAccountName(e.target.value))} />}
                </Field>
                <Field label="Giá mỗi tháng (VND)">
                    {(p) => <Input {...p} type="number" min={1000} step={1000} value={form.price_vnd_month} onChange={(e) => set('price_vnd_month', Math.max(1000, Number(e.target.value) || 0))} />}
                </Field>
                <Field label="Liên hệ hỗ trợ (hiển thị cho người mua)" className="sm:col-span-2">
                    {(p) => <Input {...p} maxLength={200} placeholder="VD: Zalo 09xx xxx xxx hoặc email hỗ trợ" value={form.support_contact ?? ''} onChange={(e) => set('support_contact', e.target.value)} />}
                </Field>
            </div>
            <Switch checked={form.enabled} onChange={(v) => set('enabled', v)} label="Mở bán gói Pro" description="Khi bật, người học thấy mã QR và thông tin tài khoản để chuyển khoản." />
            <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" loading={save.isPending}>
                    Lưu cấu hình
                </Button>
                <Button type="button" variant="outline" disabled={!complete} onClick={() => void testQr()}>
                    Tạo QR thử 1.000 đ
                </Button>
            </div>
            {preview && (
                <div className="flex flex-wrap items-center gap-4">
                    <img src={preview} alt="QR thử nghiệm" width={200} height={200} className="rounded-lg border border-border bg-white" />
                    <p className="max-w-sm text-sm text-muted">Quét bằng ứng dụng ngân hàng: tên người nhận và số tiền 1.000 đ phải hiện đúng. Không cần chuyển thật.</p>
                </div>
            )}
        </form>
    );
}

function Orders() {
    const qc = useQueryClient();
    const [status, setStatus] = useState<'open' | 'all'>('open');
    const [notes, setNotes] = useState<Record<string, string>>({});
    const [grantCode, setGrantCode] = useState('');
    const [grantMonths, setGrantMonths] = useState(1);
    const [revoking, setRevoking] = useState<Overview['subscriptions'][number] | null>(null);
    const overview = useQuery({
        queryKey: ['admin-billing', status],
        refetchInterval: 60_000,
        queryFn: async () => unwrap(await db().rpc('admin_billing_overview', { p_status: status })) as Overview,
    });
    const refresh = () => {
        void qc.invalidateQueries({ queryKey: ['admin-billing'] });
        void qc.invalidateQueries({ queryKey: ['my-plan'] });
        void qc.invalidateQueries({ queryKey: ['my-orders'] });
        void qc.invalidateQueries({ queryKey: ['app-config'] });
    };
    const confirm = useMutation({
        mutationFn: async (id: string) => {
            const r = unwrap(await db().rpc('admin_confirm_payment', { p_order: id, p_note: notes[id] ?? null })) as { ok: boolean; reason?: string };
            if (!r.ok) throw new Error(r.reason === 'user_deleted' ? 'Tài khoản người mua đã bị xóa.' : 'Đơn không còn ở trạng thái chờ.');
        },
        onSuccess: () => {
            toast.success('Đã kích hoạt Pro.');
            refresh();
        },
        onError: (e) => toast.error(errorMessage(e)),
    });
    const cancel = useMutation({
        mutationFn: async (id: string) => {
            unwrap(await db().rpc('admin_cancel_payment', { p_order: id, p_note: notes[id] ?? null }));
        },
        onSuccess: () => {
            toast.success('Đã hủy đơn.');
            refresh();
        },
        onError: (e) => toast.error(errorMessage(e)),
    });
    const grant = useMutation({
        mutationFn: async () => {
            const r = unwrap(await db().rpc('admin_grant_pro', { p_friend_code: grantCode, p_months: grantMonths, p_note: 'Tặng' })) as { ok: boolean };
            if (!r.ok) throw new Error('Không tìm thấy người học có mã bạn bè này.');
        },
        onSuccess: () => {
            toast.success('Đã tặng gói Pro.');
            setGrantCode('');
            refresh();
        },
        onError: (e) => toast.error(errorMessage(e)),
    });
    const revoke = useMutation({
        mutationFn: async (userId: string) => {
            unwrap(await db().rpc('admin_revoke_pro', { p_user: userId }));
        },
        onSuccess: () => {
            toast.success('Đã thu hồi gói Pro.');
            setRevoking(null);
            refresh();
        },
        onError: (e) => toast.error(errorMessage(e)),
    });

    if (overview.isError) return <ErrorState message={errorMessage(overview.error)} onRetry={() => void overview.refetch()} />;
    const o = overview.data;
    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs<'open' | 'all'>
                    label="Lọc đơn"
                    value={status}
                    onChange={setStatus}
                    items={[
                        { value: 'open', label: 'Chờ xử lý' },
                        { value: 'all', label: 'Tất cả' },
                    ]}
                />
                {o && <p className="text-sm text-muted">Doanh thu đã xác nhận 30 ngày: {formatVnd(o.revenue_30d_vnd)}</p>}
            </div>
            {!o ? (
                <Skeleton className="h-32 w-full" />
            ) : o.orders.length === 0 ? (
                <p className="text-sm text-muted">Không có đơn nào.</p>
            ) : (
                <ul className="divide-y divide-border">
                    {o.orders.map((order) => (
                        <li key={order.id} className="space-y-2 py-3">
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                                <span className="font-mono font-semibold">{order.code}</span>
                                <span>
                                    {order.display_name} <span className="font-mono text-xs text-muted">{order.user_ref}</span>
                                </span>
                                <span className="tabular">{order.source === 'admin_grant' ? 'Tặng' : formatVnd(order.amount_vnd)}</span>
                                <span className="text-muted">· {order.months} tháng · tạo {dateFmt.format(new Date(order.created_at))}</span>
                                <Badge tone={ORDER_STATUS_LABEL[order.status].tone}>{ORDER_STATUS_LABEL[order.status].label}</Badge>
                                {order.user_reported_at && <Badge tone="primary">Người mua báo đã chuyển {dateFmt.format(new Date(order.user_reported_at))}</Badge>}
                            </div>
                            {(order.status === 'pending' || order.status === 'expired') && (
                                <div className="flex flex-wrap items-center gap-2">
                                    <Input
                                        aria-label={`Ghi chú cho ${order.code}`}
                                        placeholder="Ghi chú (mã giao dịch ngân hàng…)"
                                        className="max-w-xs"
                                        maxLength={300}
                                        value={notes[order.id] ?? ''}
                                        onChange={(e) => setNotes((n) => ({ ...n, [order.id]: e.target.value }))}
                                    />
                                    <Button size="sm" loading={confirm.isPending} onClick={() => confirm.mutate(order.id)}>
                                        Xác nhận đã nhận tiền
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => cancel.mutate(order.id)}>
                                        Hủy đơn
                                    </Button>
                                </div>
                            )}
                            {order.admin_note && <p className="text-xs text-muted">Ghi chú: {order.admin_note}</p>}
                        </li>
                    ))}
                </ul>
            )}

            <div className="space-y-2">
                <h3 className="text-sm font-semibold">Tặng gói Pro</h3>
                <div className="flex flex-wrap gap-2">
                    <Input aria-label="Mã bạn bè của người học" placeholder="Mã bạn bè (8 ký tự)" className="max-w-48 font-mono uppercase" value={grantCode} onChange={(e) => setGrantCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))} />
                    <Select aria-label="Số tháng tặng" className="w-32" value={grantMonths} onChange={(e) => setGrantMonths(Number(e.target.value))}>
                        {MONTH_OPTIONS.map((m) => (
                            <option key={m} value={m}>
                                {m} tháng
                            </option>
                        ))}
                    </Select>
                    <Button variant="outline" disabled={grantCode.length !== 8} loading={grant.isPending} onClick={() => grant.mutate()}>
                        Tặng
                    </Button>
                </div>
            </div>

            <div className="space-y-2">
                <h3 className="text-sm font-semibold">Đang dùng Pro ({o?.subscriptions.length ?? 0})</h3>
                <ul className="divide-y divide-border text-sm">
                    {o?.subscriptions.map((s) => (
                        <li key={s.user_id} className="flex flex-wrap items-center gap-3 py-2">
                            <span className="flex-1">
                                {s.display_name} <span className="font-mono text-xs text-muted">{s.user_ref}</span>
                            </span>
                            <span className="text-muted">đến {dateFmt.format(new Date(s.current_period_end))}</span>
                            <Button size="sm" variant="ghost" onClick={() => setRevoking(s)}>
                                Thu hồi
                            </Button>
                        </li>
                    ))}
                </ul>
            </div>
            <ConfirmDialog
                open={revoking !== null}
                onClose={() => setRevoking(null)}
                title={`Thu hồi gói Pro của ${revoking?.display_name ?? ''}?`}
                description="Người dùng sẽ trở về hạn mức miễn phí ngay lập tức."
                confirmLabel="Thu hồi"
                danger
                loading={revoke.isPending}
                onConfirm={() => revoking && revoke.mutate(revoking.user_id)}
            />
        </div>
    );
}

export function BillingManager() {
    const settings = useBillingSettings();
    return (
        <Card>
            <CardHeader title="Gói Pro & thanh toán" description="Chuyển khoản ngân hàng, quản trị viên đối chiếu sao kê rồi xác nhận. Không dùng cổng thanh toán nên không mất phí giao dịch." />
            <CardBody className="space-y-8">
                {settings.isError ? <Alert tone="danger">{errorMessage(settings.error)}</Alert> : settings.data ? <SettingsForm settings={settings.data} /> : <Skeleton className="h-40 w-full" />}
                <Orders />
            </CardBody>
        </Card>
    );
}
