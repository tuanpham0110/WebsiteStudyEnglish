import { afterEach, describe, expect, it } from 'vitest';
import { setGeminiTransport } from '../ai/gemini/client';
import { GeminiTextChatProvider } from '../ai/gemini/text';
import { productionDeps } from '../index';

afterEach(() => setGeminiTransport(null));

describe('Gemini egress through the GEMINI_PROXY service binding', () => {
    it('sends every Gemini REST call to the bound proxy when present', async () => {
        const calls: { url: string; key: string | null }[] = [];
        productionDeps({
            GEMINI_PROXY: {
                fetch: async (url: string, init?: RequestInit) => {
                    calls.push({ url, key: new Headers(init?.headers).get('x-goog-api-key') });
                    return Response.json({ candidates: [{ content: { parts: [{ text: 'Hi there' }] }, finishReason: 'STOP' }] });
                },
            },
        });
        const text = await new GeminiTextChatProvider({ apiKey: 'k-123', model: 'gemini-test' }).complete({ system: 's', history: [{ role: 'user', text: 'hello' }] });
        expect(text).toBe('Hi there');
        expect(calls).toEqual([{ url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent', key: 'k-123' }]);
    });
});
