import { expect, test } from '@playwright/test';
import { clippedControls, fixtures, horizontalOverflow, mockBackend, signIn } from './mocks';

test('reading: a tapped word shows its meaning on screen, without scrolling', async ({ page }) => {
    const lesson = { ...fixtures.lessons[0], id: 'my-street', kind: 'reading', title: 'My street', title_vi: 'Phố của tôi', content: { passage: Array(12).fill('My colleague lives near a quiet park and walks to work every day.').join('\n\n'), summaryVi: 'Một con phố.', wordCount: 156 } };
    await mockBackend(page, { lessons: [lesson], vocabulary: [fixtures.vocabulary[1]] });
    await signIn(page);
    await page.goto('/app/reading/my-street');
    await page.getByRole('button', { name: 'colleague', includeHidden: true }).first().click();
    await expect(page.getByText('đồng nghiệp')).toBeInViewport();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
});

test('a finished round shows the score, stars and the answers', async ({ page }) => {
    await mockBackend(page);
    await signIn(page);
    await page.goto('/app/grammar/present-perfect');
    await page.getByRole('radio', { name: 'has worked' }).click();
    await page.getByRole('button', { name: 'Kiểm tra' }).click();
    await expect(page.getByText('Chính xác!')).toBeVisible();
    await page.getByRole('button', { name: 'Xem kết quả' }).click();
    await expect(page.getByText('1/1', { exact: true })).toBeVisible();
    await expect(page.getByRole('img', { name: '3 trên 3 sao' })).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    expect(await clippedControls(page)).toEqual([]);
});

test('irregular verbs: the table stays inside its card', async ({ page }) => {
    await mockBackend(page);
    await signIn(page);
    await page.goto('/app/grammar/irregular-verbs');
    const spill = await page.locator('table').evaluate((t) => t.getBoundingClientRect().right - t.parentElement!.getBoundingClientRect().right);
    expect(spill).toBeLessThanOrEqual(0);
});
