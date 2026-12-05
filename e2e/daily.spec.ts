import { expect, test, type Page } from '@playwright/test';
import { fixtures, mockBackend, signIn } from './mocks';

const now = () => new Date().toISOString();

const chatCard = () => ({
    id: 1,
    status: 'learning',
    interval_days: 0,
    repetitions: 0,
    lapses: 0,
    due_at: now(),
    last_reviewed_at: null,
    fsrs_card: null,
    created_at: now(),
    message_id: 'm1',
    exercise_id: null,
    messages: {
        content: 'I go to school yesterday.',
        correction: { hasErrors: true, original: 'I go to school yesterday.', corrected: 'I went to school yesterday.', explanation: 'yesterday → quá khứ đơn.', example: 'I went home early.' },
    },
    exercises: null,
});

const exerciseCard = () => ({
    ...chatCard(),
    id: 2,
    message_id: null,
    exercise_id: fixtures.exercises[0].id,
    messages: null,
    exercises: { ...fixtures.exercises[0], lessons: { kind: 'grammar', title_vi: 'Thì hiện tại hoàn thành', title: 'Present perfect' } },
});

const dueWord = () => ({
    vocabulary_id: 'v1',
    status: 'learning',
    is_favorite: false,
    ease_factor: 2.5,
    interval_days: 0,
    repetitions: 0,
    lapses: 0,
    due_at: now(),
    last_reviewed_at: null,
    created_at: now(),
    fsrs_card: null,
    vocabulary: fixtures.vocabulary[0],
});

/** PATCH on mistake_cards returns the updated row, or none for a conflict. */
async function mistakeUpdates(page: Page, rows: (body: Record<string, unknown>) => unknown[]) {
    const bodies: { url: string; body: Record<string, unknown> }[] = [];
    await page.route(/\/rest\/v1\/mistake_cards/, async (route) => {
        const req = route.request();
        if (req.method() !== 'PATCH') return route.fallback();
        const body = JSON.parse(req.postData() ?? '{}') as Record<string, unknown>;
        bodies.push({ url: req.url(), body });
        return route.fulfill({ json: rows(body) });
    });
    return bodies;
}

test.describe('mistake notebook', () => {
    test('reviews a chat correction and a wrong exercise with FSRS', async ({ page }) => {
        await signIn(page);
        await mockBackend(page, { mistake_cards: [chatCard(), exerciseCard()] });
        const updates = await mistakeUpdates(page, () => [{ id: 1 }]);
        await page.goto('/app/mistakes');

        await expect(page.getByText('I go to school yesterday.')).toBeVisible();
        await page.getByLabel(/Bạn sẽ sửa thế nào/).fill('I went to school yesterday');
        await page.getByRole('button', { name: 'Xem câu đúng' }).click();
        await expect(page.getByText('Bạn sửa giống hệt câu đúng!')).toBeVisible();
        await expect(page.getByText('yesterday → quá khứ đơn.')).toBeVisible();
        await expect(page.getByRole('button', { name: /^Chưa nhớ/ })).toContainText('phút');
        await page.getByRole('button', { name: /^Nhớ/ }).click();

        // The exercise card: answering right counts as "remembered", and the attempt is logged.
        await expect(page.getByText('She ___ here since 2022.')).toBeVisible();
        const attempt = page.waitForRequest((r) => r.url().includes('/rest/v1/exercise_attempts') && r.method() === 'POST');
        await page.getByRole('radio', { name: 'has worked' }).click();
        await page.getByRole('button', { name: 'Kiểm tra' }).click();
        await page.getByRole('button', { name: 'Hoàn tất' }).click();
        expect(JSON.parse((await attempt).postData() ?? '[]')).toMatchObject([{ exercise_id: 'present-perfect-1', is_correct: true }]);
        await expect(page.getByText('Đã ôn 2 lỗi')).toBeVisible();

        expect(updates).toHaveLength(2);
        // Optimistic concurrency: only a card nobody reviewed in the meantime is updated.
        expect(updates[0].url).toContain('last_reviewed_at=is.null');
        expect(updates[0].body).toMatchObject({ repetitions: 1, fsrs_card: { reps: 1 } });
        expect(Date.parse(String(updates[0].body.due_at))).toBeGreaterThan(Date.now());
    });

    test('a card reviewed elsewhere is skipped with a notice', async ({ page }) => {
        await signIn(page);
        await mockBackend(page, { mistake_cards: [chatCard()] });
        await mistakeUpdates(page, () => []);
        await page.goto('/app/mistakes');
        await page.getByRole('button', { name: 'Xem câu đúng' }).click();
        await page.getByRole('button', { name: /^Nhớ/ }).click();
        await expect(page.getByText('Thẻ này vừa được ôn ở nơi khác.', { exact: false })).toBeVisible();
    });

    test('lists every mistake with its source', async ({ page }) => {
        await signIn(page);
        await mockBackend(page, { mistake_cards: [chatCard(), exerciseCard()] });
        await page.goto('/app/mistakes?tab=all');
        await expect(page.getByText('Từ AI Chat')).toBeVisible();
        await expect(page.getByText('Bài: Thì hiện tại hoàn thành')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Xóa khỏi sổ lỗi' })).toHaveCount(2);
    });
});

test.describe("today's lesson", () => {
    test('runs words, mistakes, grammar and speaking, then remembers the day', async ({ page }) => {
        await signIn(page);
        await mockBackend(page, { user_vocabulary: [dueWord()], mistake_cards: [chatCard()], 'rpc:review_vocabulary': { ok: true } });
        await page.goto('/app/today');

        const steps = page.getByRole('list', { name: 'Các bước hôm nay' });
        await expect(steps.getByRole('listitem')).toHaveCount(4);

        // 1. Due words
        await page.getByRole('button', { name: 'Xem nghĩa' }).click();
        await page.getByRole('button', { name: /^Nhớ/ }).click();
        await page.getByRole('button', { name: 'Tiếp tục' }).click();

        // 2. Mistakes: skipped
        await expect(page.getByText('I go to school yesterday.')).toBeVisible();
        await page.getByRole('button', { name: 'Bỏ qua bước này' }).click();
        await expect(steps.getByText('(bỏ qua)')).toBeVisible();

        // 3. Grammar questions from the picked lesson: the whole lesson, so it is saved as completed.
        const progress = page.waitForRequest((r) => r.url().includes('/rest/v1/learning_progress') && r.method() === 'POST');
        await page.getByRole('radio', { name: 'has worked' }).click();
        await page.getByRole('button', { name: 'Kiểm tra' }).click();
        await page.getByRole('button', { name: 'Xem kết quả' }).click();
        expect(JSON.parse((await progress).postData() ?? '{}')).toMatchObject({ activity: 'grammar', ref_id: 'present-perfect', completed: true });
        await page.getByRole('button', { name: 'Tiếp tục' }).click();

        // 4. Speaking opens the speaking page on today's topic.
        const link = page.getByRole('link', { name: /Mở Luyện nói/ });
        await expect(link).toHaveAttribute('href', /\/app\/speaking\?topic=/);
        await page.getByRole('button', { name: 'Tôi đã luyện xong' }).click();
        await page.getByRole('button', { name: 'Tiếp tục' }).click();
        await expect(page.getByText('Xong bài học hôm nay!')).toBeVisible();
        await expect(page.getByText('Bạn đã hoàn thành 3/4 bước', { exact: false })).toBeVisible();

        // Same day: the page and the dashboard know it is done; "Học thêm" starts again.
        await page.reload();
        await expect(page.getByText('Bạn đã xong bài học hôm nay')).toBeVisible();
        await page.getByRole('button', { name: 'Học thêm' }).click();
        await expect(page.getByRole('button', { name: 'Xem nghĩa' })).toBeVisible();
        await page.goto('/app');
        await expect(page.getByRole('main').getByRole('link', { name: 'Đã xong bài hôm nay' })).toBeVisible();
    });

    test('dashboard shows what is waiting today', async ({ page }) => {
        await signIn(page);
        await mockBackend(page);
        await page.goto('/app');
        await page.getByRole('main').getByRole('link', { name: 'Bài học hôm nay' }).click();
        await expect(page).toHaveURL(/\/app\/today$/);
        // Nothing due: grammar and speaking only.
        await expect(page.getByRole('list', { name: 'Các bước hôm nay' }).getByRole('listitem')).toHaveCount(2);
    });
});
