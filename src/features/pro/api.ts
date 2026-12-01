import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { db, unwrap } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

export type BillingSettings = {
    enabled: boolean;
    price_vnd_month: number;
    bank_bin: string | null;
    bank_name: string | null;
    account_number: string | null;
    account_name: string | null;
    support_contact: string | null;
};

export type PaymentOrder = {
    id: string;
    code: string;
    months: 1 | 3 | 6 | 12;
    amount_vnd: number;
    source: 'transfer' | 'admin_grant';
    status: 'pending' | 'paid' | 'cancelled' | 'expired';
    user_reported_at: string | null;
    created_at: string;
    expires_at: string;
    paid_at: string | null;
    period_end: string | null;
};

export type MyPlan = { plan: 'free' | 'pro'; current_period_end: string | null; billing_enabled: boolean };

export const MONTH_OPTIONS = [1, 3, 6, 12] as const;
const ORDER_COLUMNS = 'id, code, months, amount_vnd, source, status, user_reported_at, created_at, expires_at, paid_at, period_end';
const BILLING_COLUMNS = 'enabled, price_vnd_month, bank_bin, bank_name, account_number, account_name, support_contact';

export const formatVnd = (n: number) => `${new Intl.NumberFormat('vi-VN').format(n)} đ`;

export function useMyPlan() {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['my-plan', user?.id],
        enabled: Boolean(user),
        staleTime: 30_000,
        queryFn: async () => unwrap(await db().rpc('get_my_plan')) as MyPlan,
    });
}

export function useBillingSettings() {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['billing-settings'],
        enabled: Boolean(user),
        staleTime: 60_000,
        queryFn: async () => unwrap(await db().from('billing_settings').select(BILLING_COLUMNS).single()) as BillingSettings,
    });
}

export function useMyOrders() {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['my-orders', user?.id],
        enabled: Boolean(user),
        queryFn: async () =>
            (unwrap(await db().from('payment_orders').select(ORDER_COLUMNS).eq('user_id', user!.id).order('created_at', { ascending: false }).limit(20)) ??
                []) as PaymentOrder[],
    });
}

const ORDER_ERRORS: Record<string, string> = {
    billing_disabled: 'Gói Pro chưa mở đăng ký.',
    too_many_pending: 'Bạn đang có 3 đơn chờ thanh toán. Hãy hoàn tất hoặc hủy bớt trước khi tạo đơn mới.',
};

export function useOrderMutations() {
    const qc = useQueryClient();
    const invalidate = () => {
        void qc.invalidateQueries({ queryKey: ['my-orders'] });
        void qc.invalidateQueries({ queryKey: ['my-plan'] });
    };
    const create = useMutation({
        mutationFn: async (months: number) => {
            const result = unwrap(await db().rpc('create_payment_order', { p_months: months })) as { ok: boolean; reason?: string; order?: PaymentOrder };
            if (!result.ok || !result.order) throw new Error(ORDER_ERRORS[result.reason ?? ''] ?? 'Không tạo được đơn hàng.');
            return result.order;
        },
        onSuccess: invalidate,
    });
    const reportSent = useMutation({
        mutationFn: async (id: string) => {
            unwrap(await db().rpc('report_payment_sent', { p_order: id }));
        },
        onSuccess: invalidate,
    });
    const cancel = useMutation({
        mutationFn: async (id: string) => {
            unwrap(await db().rpc('cancel_payment_order', { p_order: id }));
        },
        onSuccess: invalidate,
    });
    return { create, reportSent, cancel };
}
