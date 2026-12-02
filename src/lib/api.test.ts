import { afterEach, describe, expect, it, vi } from 'vitest';
import { streamChat } from './api';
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
