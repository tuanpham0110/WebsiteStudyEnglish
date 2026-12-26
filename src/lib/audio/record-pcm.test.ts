import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MicChunk } from './mic-capture';
import { recordPcm } from './record-pcm';

const mic = vi.hoisted(() => ({ onChunk: null as null | ((chunk: MicChunk) => void), stop: vi.fn(async () => {}) }));
vi.mock('./mic-capture', async (original) => ({
    ...(await original<typeof import('./mic-capture')>()),
    startMicCapture: async (options: { onChunk: (chunk: MicChunk) => void }) => {
        mic.onChunk = options.onChunk;
        return { stop: mic.stop };
    },
}));
const chunk = (n: number) => mic.onChunk!({ pcm: new Int16Array(n).fill(1), rms: 0.1 });

describe('recordPcm', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        mic.stop.mockClear();
    });
    afterEach(() => vi.useRealTimers());

    it('says it is listening only once audio arrives, and counts the time from there', async () => {
        const listening = vi.fn();
        const task = recordPcm(listening, 2);
        await vi.advanceTimersByTimeAsync(5000);
        expect(listening).not.toHaveBeenCalled();
        chunk(1600);
        chunk(1600);
        expect(listening).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(2000);
        expect(await task.result).toHaveLength(3200);
        expect(mic.stop).toHaveBeenCalled();
    });

    it('fails with a clear message when the microphone stays silent', async () => {
        const failed = expect(recordPcm().result).rejects.toThrow('không gửi âm thanh');
        await vi.advanceTimersByTimeAsync(8000);
        await failed;
        expect(mic.stop).toHaveBeenCalled();
    });

    it('returns nothing when aborted and stops at the sample limit', async () => {
        const aborted = recordPcm();
        aborted.abort();
        expect(await aborted.result).toBeNull();
        const full = recordPcm(undefined, 1);
        await vi.advanceTimersByTimeAsync(0);
        chunk(20000);
        expect(await full.result).toHaveLength(16000);
    });
});
