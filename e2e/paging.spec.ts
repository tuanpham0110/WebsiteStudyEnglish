import { expect, test, type Route } from '@playwright/test';
import { mockBackend, signIn } from './mocks';

// The shared mock ignores paging; these routes answer like PostgREST does, so the
// tests prove the app asks for (and shows) data past the first page.

const CONVERSATION = '44444444-4444-4444-8444-444444444444';
const base = Date.parse('2026-12-01T08:00:00.000Z');
// 250 messages, newest last. Pairs share a timestamp to exercise the id tie-breaker.
const messages = Array.from({ length: 250 }, (_, i) => ({
    id: `m-${String(i + 1).padStart(3, '0')}`,
    role: i % 2 ? 'assistant' : 'user',
    content: `Message ${i + 1}`,
    correction: null,
    translation_vi: null,
    created_at: new Date(base + Math.floor(i / 2) * 1000).toISOString(),
}));

function serveRange(route: Route, rows: unknown[], total: number) {
    const url = new URL(route.request().url());
    const offset = Number(url.searchParams.get('offset') ?? 0);
    const limit = Number(url.searchParams.get('limit') ?? rows.length);
    const page = rows.slice(offset, offset + limit);
    return route.fulfill({
        json: page,
        headers: {
            'content-range': `${offset}-${offset + page.length - 1}/${total}`,
            // Supabase exposes it too; without this the browser hides the total.
            'access-control-expose-headers': 'Content-Range',
        },
    });
}

test.beforeEach(async ({ page }) => {
    await signIn(page);
    await mockBackend(page, {
        conversations: [{ id: CONVERSATION, title: 'Long chat', kind: 'chat', mode: 'conversation_partner', level: 'B1', topic: null, scenario_id: null, auto_correct: true, report: null, last_message_at: messages.at(-1)!.created_at }],
    });
});

test('a long conversation loads older messages on request', async ({ page }) => {
    const cursors: string[] = [];
    await page.route('https://e2e.supabase.co/rest/v1/messages?*', (route) => {
        const or = new URL(route.request().url()).searchParams.get('or');
        let rows = [...messages].reverse(); // newest first, like the query asks
        if (or) {
            cursors.push(or);
            const oldest = /id\.lt\."([^"]+)"/.exec(or)![1];
            rows = rows.filter((m) => m.id < oldest);
        }
        return serveRange(route, rows, rows.length);
    });
    await page.goto(`/app/chat/${CONVERSATION}`);
    await expect(page.getByText('Message 250', { exact: true })).toBeVisible();
    await expect(page.getByText('Message 50', { exact: true })).toHaveCount(0);

    await page.getByRole('button', { name: 'Tải tin nhắn cũ hơn' }).click();
    await expect(page.getByText('Message 1', { exact: true })).toBeAttached();
    await expect(page.getByRole('button', { name: 'Tải tin nhắn cũ hơn' })).toHaveCount(0);
    // Cursor = the oldest shown message (51), with the same-timestamp tie-break on id.
    const at = messages[50].created_at;
    expect(cursors).toEqual([`(created_at.lt."${at}",and(created_at.eq."${at}",id.lt."m-051"))`]);
    await expect(page.getByText(/Message \d+/)).toHaveCount(250);
});

test('the dictionary shows the real total and loads more words', async ({ page }) => {
    const words = Array.from({ length: 150 }, (_, i) => ({
        id: `w-${String(i).padStart(3, '0')}`, owner_id: null, word: `word${String(i).padStart(3, '0')}`, part_of_speech: 'noun', ipa: null,
        meaning_vi: `nghĩa ${i}`, definition_en: null, example_en: null, example_vi: null, level: 'B1', topic: 'work',
    }));
    const offsets: string[] = [];
    await page.route('https://e2e.supabase.co/rest/v1/vocabulary?*', (route) => {
        offsets.push(new URL(route.request().url()).searchParams.get('offset') ?? '-');
        return serveRange(route, words, words.length);
    });
    await page.goto('/app/vocabulary');
    await expect(page.getByText('Đang hiện 100 / 150 mục từ')).toBeVisible();
    await page.getByRole('button', { name: 'Xem thêm từ' }).click();
    await expect(page.getByText('150 mục từ', { exact: true })).toBeVisible();
    await expect(page.getByText('word149')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xem thêm từ' })).toHaveCount(0);
    expect(offsets).toContain('100');
});
