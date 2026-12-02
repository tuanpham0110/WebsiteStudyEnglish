import { describe, expect, it, vi } from 'vitest';
import { readLimitedText } from '../lib/request-body';
import { makeTestApp } from './fakes';

const bodyRequest = (body: ReadableStream<Uint8Array>) => new Request('http://localhost/api/chat/stream', {
    method: 'POST', body, duplex: 'half',
} as RequestInit);

describe('bounded request bodies', () => {
    it('counts UTF-8 bytes rather than JS string length', async () => {
        const request = new Request('https://app.test', { method: 'POST', body: 'ế'.repeat(4) });
        await expect(readLimitedText(request, 10)).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });
    });
    it('cancels oversized chunked bodies before reading the rest', async () => {
        const cancel = vi.fn();
        const stream = new ReadableStream<Uint8Array>({
            pull(controller) { controller.enqueue(new Uint8Array(8)); }, cancel,
        });
        await expect(readLimitedText(bodyRequest(stream), 10)).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });
        expect(cancel).toHaveBeenCalledOnce();
        expect(stream.locked).toBe(false);
    });
    it('decodes multibyte characters split across chunks', async () => {
        const bytes = new TextEncoder().encode('{"text":"ế"}');
        const stream = new ReadableStream<Uint8Array>({ start(c) {
            for (const b of bytes) c.enqueue(new Uint8Array([b]));
            c.close();
        } });
        expect(await readLimitedText(bodyRequest(stream), bytes.length)).toBe('{"text":"ế"}');
    });
    it('returns HTTP 413 before consuming quota, even with a false Content-Length', async () => {
        const { request, db } = makeTestApp();
        const response = await request('/api/chat/stream', { method: 'POST', token: 'token-a',
            headers: { 'Content-Length': '1' }, body: JSON.stringify({ message: 'hi', level: 'A2', extra: 'ế'.repeat(6000) }),
        });
        expect(response.status).toBe(413);
        expect(db.quotaCalls).toHaveLength(0);
    });
});
