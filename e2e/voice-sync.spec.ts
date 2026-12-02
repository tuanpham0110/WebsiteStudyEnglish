import { test, expect } from '@playwright/test';
import { mockBackend, signIn, USER_ID } from './mocks';

test('failed voice upload survives reload as pending and can be retried', async ({ page }) => {
    await mockBackend(page);
    await signIn(page);
    const id = '70000000-0000-4000-8000-000000000003';
    let ready = false;
    let attempts = 0;
    await page.route('**/rest/v1/rpc/list_my_voice_clips', route => route.fulfill({ json: [{
        id, sentence: 'Keep my recording', recorded_at: '2026-12-02T00:00:00Z', size_bytes: 3,
        storage_path: `${USER_ID}/${id}.wav`, sync_status: ready ? 'ready' : 'pending',
    }] }));
    await page.route('**/rest/v1/voice_clips*', route => route.fulfill({ status: 409, json: { code: '23505', message: 'duplicate key' } }));
    await page.route('**/storage/v1/object/voice-journal/**', route => {
        attempts++;
        if (attempts === 1) return route.fulfill({ status: 500, json: { message: 'Upload interrupted', statusCode: '500' } });
        ready = true;
        return route.fulfill({ json: { Key: `${USER_ID}/${id}.wav` } });
    });
    await page.goto('/app/pronunciation');
    await page.evaluate(async ({ userId, id }) => {
        await new Promise<void>((resolve, reject) => {
            const request = indexedDB.open('englishai-recordings', 1);
            request.onupgradeneeded = () => request.result.createObjectStore('clips', { keyPath: 'id' }).createIndex('userId', 'userId');
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                const db = request.result;
                const tx = db.transaction('clips', 'readwrite');
                tx.objectStore('clips').put({ id, userId, sentence: 'Keep my recording', createdAt: '2026-12-02T00:00:00Z', audio: new Blob(['wav'], { type: 'audio/wav' }) });
                tx.oncomplete = () => { db.close(); resolve(); };
                tx.onabort = () => { db.close(); reject(tx.error); };
            };
        });
    }, { userId: USER_ID, id });
    await page.reload();
    const sync = page.getByRole('button', { name: 'Đồng bộ lên tài khoản', exact: true });
    await expect(page.getByText('Đã đồng bộ lên tài khoản', { exact: true })).toHaveCount(0);
    await sync.click();
    await expect(page.getByText('Upload interrupted', { exact: true })).toBeVisible();
    await page.reload();
    await expect(sync).toBeVisible();
    await expect(page.getByText('Đã đồng bộ lên tài khoản', { exact: true })).toHaveCount(0);
    await sync.click();
    await expect(page.getByText('Đã đồng bộ lên tài khoản', { exact: true })).toBeVisible();
    expect(attempts).toBe(2);
    await page.reload();
    await expect(page.getByText('Đã đồng bộ lên tài khoản', { exact: true })).toBeVisible();
});
