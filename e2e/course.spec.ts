import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { horizontalOverflow, mockBackend, signIn } from './mocks';

const course = JSON.parse(readFileSync('src/features/course/course.json', 'utf8'));
const unit = course.units[0];
const strip = (s: string) => s.toLowerCase().replace(/[.,!?]/g, '');

/** Answers the question on screen from the course data; `wrong` picks a wrong option instead. */
async function answer(page: Page, wrong = false) {
    const options = page.getByRole('radio');
    const check = page.getByRole('button', { name: 'Kiểm tra' });
    if (await options.count()) {
        const prompt = (await page.locator('p.text-lg').innerText()).trim();
        const texts = await options.locator('span:last-child').allInnerTexts();
        const word = /^“(.+)” nghĩa/.exec(prompt)?.[1];
        const meaning = /nghĩa là “(.+)”/.exec(prompt)?.[1];
        const heard = async () => /“(.+)”/.exec((await page.getByRole('button', { name: /^Nghe “/ }).first().getAttribute('aria-label')) ?? '')?.[1];
        const right = word ? course.words[word].vi : meaning ? texts.find((t) => course.words[t]?.vi === meaning) : await heard();
        const index = texts.indexOf(right);
        // For "listen and choose" the sound is the question, so any option is a guess here.
        await options.nth(index < 0 ? 0 : wrong ? (index + 1) % 4 : index).click();
    } else if (await page.getByLabel('Câu của bạn').count()) {
        const vi = /“(.+)”/.exec(await page.getByText('Ghép thành câu').innerText())![1];
        const [en] = unit.sentences.find((s: string[]) => s[1] === vi);
        for (const token of en.split(' ')) await page.locator('button.border-border-strong').filter({ hasText: new RegExp(`^${token.replace(/[?.]/g, '\\$&')}$`) }).first().click();
    } else {
        const prompt = (await page.locator('p.text-lg').innerText()).trim();
        const meaning = /nghĩa là “(.+)”/.exec(prompt)?.[1];
        const hint = prompt.split(':').pop()!.trim()[0];
        const text = meaning
            ? unit.words.find((w: string) => course.words[w].vi === meaning && w[0] === hint)
            : strip(prompt) === strip(unit.mistake[0])
              ? unit.mistake[1]
              : 'not heard';
        await page.getByLabel('Câu trả lời').fill(text);
    }
    await check.click();
    const correct = await page.getByText('Chính xác!').isVisible();
    if (!correct) await expect(page.getByText(/^Đáp án:/)).toBeVisible();
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    return correct;
}

test('a beginner studies a whole unit; a wrong answer comes back until it is right', async ({ page }) => {
    test.setTimeout(90_000);
    // No speech engine: the listening questions are replaced by written ones.
    await page.addInitScript(() => Reflect.deleteProperty(window, 'speechSynthesis'));
    const saved: { url: string; body: string }[] = [];
    page.on('request', (r) => {
        if (r.method() === 'POST' && r.url().includes('/rest/v1/')) saved.push({ url: r.url(), body: r.postData() ?? '' });
    });
    await mockBackend(page);
    await signIn(page);
    await page.goto('/app/course');
    await page.getByRole('link', { name: 'Bắt đầu bài 1' }).click();
    await expect(page.getByRole('heading', { level: 1, name: unit.title })).toBeVisible();
    await expect(page.getByText(unit.pattern)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tự nói' })).toBeDisabled();
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await expect(page.getByText(unit.words[0], { exact: true }).first()).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await page.getByRole('button', { name: 'Vào luyện tập' }).click();

    expect(await answer(page, true)).toBe(false);
    let sawRepeat = false;
    for (let i = 0; i < 40 && !(await page.getByRole('button', { name: 'Hoàn thành bài' }).isVisible()); i++) {
        sawRepeat ||= await page.getByText('Làm lại câu đã sai').isVisible();
        expect(await answer(page)).toBe(true);
    }
    expect(sawRepeat).toBe(true);
    await page.getByRole('button', { name: /xem câu mẫu/ }).click();
    await expect(page.getByText(unit.task.model)).toBeVisible();
    await page.getByRole('button', { name: 'Hoàn thành bài' }).click();
    await expect(page.getByText('Hoàn thành bài 1!')).toBeVisible();
    await expect(page.getByRole('link', { name: /Bài 2:/ })).toBeVisible();

    const progress = saved.filter((s) => s.url.includes('learning_progress')).map((s) => JSON.parse(s.body)).flat().find((r) => r.completed);
    expect(progress).toMatchObject({ ref_id: unit.id, activity: 'vocabulary' });
    // One wrong first try: the score is honest, not 100 after the repeat.
    expect(progress.score).toBeGreaterThan(80);
    expect(progress.score).toBeLessThan(100);
});
