import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadVoices } from './tts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
describe('voice-list lifecycle', () => {
    it('removes the listener when the browser never emits voiceschanged', async () => {
        vi.useFakeTimers();
        const synth = new EventTarget();
        const remove = vi.spyOn(synth, 'removeEventListener');
        vi.stubGlobal('speechSynthesis', Object.assign(synth, { getVoices: () => [] }));
        const result = loadVoices(100);
        await vi.advanceTimersByTimeAsync(100);
        await expect(result).resolves.toEqual([]);
        expect(remove).toHaveBeenCalledWith('voiceschanged', expect.any(Function));
        expect(vi.getTimerCount()).toBe(0);
    });
});
