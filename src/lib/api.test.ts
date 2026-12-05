import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiRequestError, errorMessage, shouldRetryQuery, streamChat } from './api';
import { readSse } from './sse';

vi.mock('./supabase', () => ({ supabase: null }));
afterEach(() => vi.unstubAllGlobals());
const request = { message: 'Hi', level: 'A2' as const, autoCorrect: false, mode: 'conversation_partner' as const, explanationLanguage: 'vi' as const };

describe('chat streaming completion', () => {
    it('rejects a truncated stream instead of reporting success', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => new Response('event: delta\ndata: {"text":"partial"}\n\n')));
        await expect(streamChat(request, {})).rejects.toMatchObject({ code: 'PROVIDER_ERROR' });
    });
    it('accepts a completed stream and preserves provider errors even after done', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => new Response('event: done\ndata: {"assistantMessageId":null}\n\n')));
        await expect(streamChat(request, {})).resolves.toBeUndefined();
        vi.stubGlobal('fetch', vi.fn(async () => new Response('event: error\ndata: {"code":"PROVIDER_QUOTA","message":"Busy"}\n\nevent: done\ndata: {"assistantMessageId":null}\n\n')));
        await expect(streamChat(request, {})).rejects.toMatchObject({ code: 'PROVIDER_QUOTA' });
    });
    it('cancels the underlying stream when its consumer stops early', async () => {
        const cancel = vi.fn();
        const body = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new TextEncoder().encode('data: hello\n\n')); }, cancel });
        for await (const item of readSse(body)) { expect(item.data).toBe('hello'); break; }
        expect(cancel).toHaveBeenCalledOnce();
        expect(body.locked).toBe(false);
    });
});

// Like fetch: never answers, rejects with the signal's reason (also if already aborted).
const hangingFetch = vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
    if (init.signal?.aborted) return reject(init.signal.reason);
    init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
}));

describe('api() robustness', () => {
    it('times out a request that never answers', async () => {
        vi.useFakeTimers();
        try {
            vi.stubGlobal('fetch', hangingFetch);
            const pending = api('/api/config', { timeoutMs: 1000 });
            const assertion = expect(pending).rejects.toMatchObject({ name: 'TimeoutError' });
            await vi.advanceTimersByTimeAsync(1000);
            await assertion;
            expect(errorMessage(await pending.catch((e) => e))).toContain('quá lâu');
        } finally {
            vi.useRealTimers();
        }
    });
    it('keeps the caller’s abort distinct from a timeout', async () => {
        vi.stubGlobal('fetch', hangingFetch);
        const controller = new AbortController();
        const pending = api('/api/config', { signal: controller.signal });
        controller.abort(new DOMException('stop', 'AbortError'));
        expect(errorMessage(await pending.catch((e) => e))).toBe('Đã hủy yêu cầu.');
    });
    it('reports a non-JSON success body (SPA fallback) as a readable error', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => new Response('<!doctype html><html></html>', { status: 200, headers: { 'content-type': 'text/html' } })));
        const error = await api('/api/config').catch((e) => e);
        expect(error).toBeInstanceOf(ApiRequestError);
        expect(errorMessage(error)).toContain('không hợp lệ');
    });
    it('skips a malformed stream event but still requires completion', async () => {
        const deltas: string[] = [];
        vi.stubGlobal('fetch', vi.fn(async () => new Response('event: delta\ndata: {oops\n\nevent: delta\ndata: {"text":"ok"}\n\nevent: done\ndata: {"assistantMessageId":"m1"}\n\n')));
        await expect(streamChat(request, { onDelta: (t) => deltas.push(t) })).resolves.toBeUndefined();
        expect(deltas).toEqual(['ok']);
    });
});

describe('query retry policy', () => {
    it('retries network/server failures once, never client errors or timeouts', () => {
        expect(shouldRetryQuery(0, new TypeError('Failed to fetch'))).toBe(true);
        expect(shouldRetryQuery(0, new ApiRequestError('INTERNAL', 'x', 500))).toBe(true);
        expect(shouldRetryQuery(1, new TypeError('Failed to fetch'))).toBe(false);
        for (const status of [401, 403, 404, 429]) expect(shouldRetryQuery(0, new ApiRequestError('X', 'x', status))).toBe(false);
        expect(shouldRetryQuery(0, new DOMException('t', 'TimeoutError'))).toBe(false);
    });
});
