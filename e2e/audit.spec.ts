import { test, expect } from '@playwright/test';
import { mockBackend, signIn, USER_ID } from './mocks';

test('writing ignores another account draft and saves under the current account', async ({ page }) => {
    await mockBackend(page);
    await signIn(page);
    await page.addInitScript(() => {
        localStorage.setItem('englishai.writing-draft', JSON.stringify({ text: 'Legacy private essay', type: 'essay', prompt: '' }));
        localStorage.setItem('englishai.writing-draft:another-user', JSON.stringify({ text: 'Another user private essay', type: 'essay', prompt: '' }));
    });
    await page.goto('/app/writing');
    const input = page.getByLabel('Bài viết của bạn');
    await expect(input).toHaveValue('');
    await input.fill('My own private writing draft.');
    await expect.poll(() => page.evaluate((id) => localStorage.getItem(`englishai.writing-draft:${id}`), USER_ID)).toContain('My own private writing draft.');
    await page.reload();
    await expect(input).toHaveValue('My own private writing draft.');
});

test('truncated chat streams show an error instead of a completed answer', async ({ page }) => {
    await mockBackend(page);
    await signIn(page);
    await page.route('**/api/chat/stream', (route) => route.fulfill({
        contentType: 'text/event-stream', body:
            'event: meta\ndata: {"conversationId":"11111111-1111-4111-8111-111111111110","userMessageId":"11111111-1111-4111-8111-111111111112"}\n\n' +
            'event: delta\ndata: {"text":"Partial answer"}\n\n',
    }));
    await page.goto('/app/chat');
    await page.getByLabel('Tin nhắn', { exact: true }).fill('Hello');
    await page.getByRole('button', { name: 'Gửi', exact: true }).click();
    await expect(page.getByText('Kết nối bị ngắt trước khi hoàn tất câu trả lời. Vui lòng thử lại.')).toBeVisible();
});
