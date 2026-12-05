import { expect, test, type Request } from '@playwright/test';
import { fixtures, mockBackend, signIn } from './mocks';

const rpcBody = (request: Request) => JSON.parse(request.postData() ?? '{}') as Record<string, unknown>;

test.describe('community', () => {
    test('shows the weekly friends leaderboard and an honest XP rule', async ({ page }) => {
        await signIn(page);
        await mockBackend(page);
        const call = page.waitForRequest((r) => r.url().includes('/rpc/get_leaderboard'));
        await page.goto('/app/community');
        expect(rpcBody(await call)).toEqual({ p_scope: 'friends', p_week_offset: 0 });
        const board = page.getByRole('list', { name: 'Bảng xếp hạng' });
        await expect(board.getByText('Minh')).toBeVisible();
        await expect(board.getByText('340 XP')).toBeVisible();
        await expect(page.getByText('(bạn)')).toBeVisible();
        await expect(page.getByText('tối đa 120', { exact: false })).toBeVisible();

        const global = page.waitForRequest((r) => r.url().includes('/rpc/get_leaderboard') && rpcBody(r).p_scope === 'global');
        await page.getByRole('radio', { name: 'Toàn hệ thống' }).click();
        await global;
        await expect(page.getByText('Bạn đang ẩn trên bảng xếp hạng toàn hệ thống')).toBeVisible();
    });

    test('adds a friend by code and accepts an incoming request', async ({ page }) => {
        await signIn(page);
        await mockBackend(page);
        await page.goto('/app/community?tab=friends');
        await expect(page.getByTestId('friend-code')).toHaveText('K7M2QXPA');

        await page.getByLabel('Mã bạn bè').fill('ab3d-ef9h');
        await expect(page.getByLabel('Mã bạn bè')).toHaveValue('AB3DEF9H');
        const send = page.waitForRequest((r) => r.url().includes('/rpc/send_friend_request'));
        await page.getByRole('button', { name: 'Mời', exact: true }).click();
        expect(rpcBody(await send)).toEqual({ p_code: 'AB3DEF9H' });
        await expect(page.getByText('Đã gửi lời mời kết bạn.')).toBeVisible();

        const accept = page.waitForRequest((r) => r.url().includes('/rpc/respond_friend_request'));
        await page.getByRole('button', { name: 'Chấp nhận' }).click();
        expect(rpcBody(await accept)).toEqual({ p_requester: '66666666-6666-4666-8666-666666666666', p_accept: true });
    });
});

test.describe('Pro plan', () => {
    test('compares plans, discloses shared limits and shows a VietQR for a pending order', async ({ page }) => {
        await signIn(page);
        await mockBackend(page, { payment_orders: [fixtures.pendingOrder] });
        await page.goto('/app/pro');
        await expect(page.getByText('Bạn đang dùng gói Miễn phí')).toBeVisible();
        await expect(page.getByRole('cell', { name: '200 lượt' })).toBeVisible();
        await expect(page.getByText('không chuyển sang dịch vụ AI trả phí', { exact: false })).toBeVisible();

        const order = page.getByTestId('pay-order');
        await expect(order.getByRole('img', { name: 'Mã VietQR để chuyển khoản' })).toBeVisible();
        await expect(order.getByText('0123456789')).toBeVisible();
        await expect(order.getByText('49.000 đ')).toBeVisible();
        await expect(order.getByText('EAI7K2MQP').first()).toBeVisible();

        const report = page.waitForRequest((r) => r.url().includes('/rpc/report_payment_sent'));
        await order.getByRole('button', { name: 'Tôi đã chuyển khoản' }).click();
        expect(rpcBody(await report)).toEqual({ p_order: fixtures.pendingOrder.id });
    });

    test('creates an order with the server-side price', async ({ page }) => {
        await signIn(page);
        await mockBackend(page);
        await page.goto('/app/pro');
        await page.getByRole('radio', { name: /3 tháng/ }).click();
        await expect(page.getByRole('button', { name: 'Tạo đơn 147.000 đ' })).toBeVisible();
        const create = page.waitForRequest((r) => r.url().includes('/rpc/create_payment_order'));
        await page.getByRole('button', { name: 'Tạo đơn 147.000 đ' }).click();
        // Only the number of months is sent; the database computes the amount.
        expect(rpcBody(await create)).toEqual({ p_months: 3 });
    });

    test('admin confirms a bank transfer', async ({ page }) => {
        await signIn(page);
        await mockBackend(page);
        await page.goto('/app/admin');
        await expect(page.getByText('Người mua báo đã chuyển', { exact: false })).toBeVisible();
        await page.getByLabel('Ghi chú cho EAI7K2MQP').fill('VCB 0112');
        const confirm = page.waitForRequest((r) => r.url().includes('/rpc/admin_confirm_payment'));
        await page.getByRole('button', { name: 'Xác nhận đã nhận tiền' }).click();
        expect(rpcBody(await confirm)).toEqual({ p_order: fixtures.pendingOrder.id, p_note: 'VCB 0112' });
        await expect(page.getByText('Đã kích hoạt Pro.')).toBeVisible();
    });
});

test('FSRS review stores the scheduler state and shows interval previews', async ({ page }) => {
    await signIn(page);
    const now = new Date().toISOString();
    await mockBackend(page, {
        user_vocabulary: [
            {
                vocabulary_id: 'v1',
                status: 'learning',
                is_favorite: false,
                ease_factor: 2.5,
                interval_days: 0,
                repetitions: 0,
                lapses: 0,
                due_at: now,
                last_reviewed_at: null,
                created_at: now,
                fsrs_card: null,
                vocabulary: fixtures.vocabulary[0],
            },
        ],
        'rpc:review_vocabulary': { ok: true },
    });
    await page.goto('/app/vocabulary?tab=review');
    await page.getByRole('button', { name: 'Xem nghĩa' }).click();
    await expect(page.getByRole('button', { name: /^Quên/ })).toContainText('phút');
    // Schedule + review log are written by one transactional RPC.
    const update = page.waitForRequest((r) => r.url().includes('/rest/v1/rpc/review_vocabulary') && r.method() === 'POST');
    await page.getByRole('button', { name: /^Nhớ/ }).click();
    const body = JSON.parse((await update).postData() ?? '{}');
    expect(body.p_fsrs_card).toMatchObject({ reps: 1, state: expect.any(Number), stability: expect.any(Number) });
    expect(body.p_repetitions).toBe(1);
    expect(body.p_rating).toBe(2);
    expect(body.p_expected_last_reviewed_at).toBeNull();
    expect(Date.parse(body.p_due_at)).toBeGreaterThan(Date.now());
    await expect(page.getByText('Đã ôn 1 từ')).toBeVisible();
});

test('settings explain reminders and leaderboard visibility', async ({ page }) => {
    await signIn(page);
    await mockBackend(page);
    await page.goto('/app/settings');
    await expect(page.getByRole('heading', { name: 'Lịch ôn từ vựng (FSRS)' })).toBeVisible();
    await expect(page.getByLabel('Tỉ lệ nhớ mục tiêu')).toHaveValue('0.9');
    await expect(page.getByRole('heading', { name: 'Nhắc học' })).toBeVisible();
    // The preview server has no VAPID key configured: say so instead of offering a broken switch.
    await expect(page.getByText('Máy chủ chưa cấu hình thông báo đẩy', { exact: false })).toBeVisible();
    const optIn = page.waitForRequest((r) => r.url().includes('/rest/v1/profiles') && r.method() === 'PATCH');
    await page.getByRole('switch', { name: 'Hiện tên trên bảng xếp hạng toàn hệ thống' }).click();
    expect(JSON.parse((await optIn).postData() ?? '{}')).toEqual({ leaderboard_opt_in: true });
});

test('festive effects: snow behind content, Santa follows the mouse, all can be switched off and stay off', async ({ page }, info) => {
    await page.goto('/');
    const snow = page.getByTestId('snowfall');
    await expect(snow).toBeAttached();
    expect(await snow.evaluate((el) => ({ z: getComputedStyle(el).zIndex, events: getComputedStyle(el).pointerEvents }))).toEqual({ z: '-10', events: 'none' });
    await expect(page.getByTestId('christmas-lights').first()).toBeVisible();

    const layer = page.getByTestId('santa-layer');
    await expect(layer).toBeAttached();
    expect(await layer.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
    if (info.project.name === 'desktop') {
        const sleigh = page.getByTestId('santa-sleigh');
        const x = async () => (await sleigh.boundingBox())!.x;
        await page.mouse.move(300, 500);
        await page.waitForTimeout(1200);
        const nearLeft = await x();
        await page.mouse.move(1100, 500, { steps: 6 });
        await page.waitForTimeout(1200);
        expect(await x()).toBeGreaterThan(nearLeft + 300);
        // Clicking through the effect layer still reaches the page.
        await page.getByRole('link', { name: 'Đăng nhập' }).first().click();
        await expect(page).toHaveURL(/\/login/);
        await page.goto('/');
    }

    await page.getByRole('button', { name: 'Hiệu ứng Giáng sinh' }).first().click();
    await page.getByRole('switch', { name: 'Tuyết rơi' }).click();
    await page.getByRole('switch', { name: 'Ông già Noel bay theo' }).click();
    await page.getByRole('switch', { name: 'Đèn nháy' }).click();
    await expect(snow).toHaveCount(0);
    await expect(layer).toHaveCount(0);
    await expect(page.getByTestId('christmas-lights')).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId('snowfall')).toHaveCount(0);
    await expect(page.getByTestId('santa-layer')).toHaveCount(0);
    await page.getByRole('button', { name: 'Hiệu ứng Giáng sinh' }).first().click();
    await expect(page.getByRole('switch', { name: 'Tuyết rơi' })).toHaveAttribute('aria-checked', 'false');
});
