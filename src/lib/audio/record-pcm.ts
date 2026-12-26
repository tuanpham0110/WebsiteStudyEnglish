import { MicError, startMicCapture, type MicCapture } from './mic-capture';
import { concatInt16 } from './pcm';

export type PcmRecording = { result: Promise<Int16Array | null>; stop: () => void; abort: () => void };

/** Give up when an opened microphone sends nothing for this long. */
const NO_AUDIO_MS = 8000;

/**
 * One bounded capture shared by local journaling and acoustic assessment.
 * `onListening` runs when the first audio arrives, not when the microphone opens:
 * on a slow device the start of the sentence would otherwise be lost.
 */
export function recordPcm(onListening?: () => void, maxSeconds = 15): PcmRecording {
    const chunks: Int16Array[] = [];
    const maxSamples = Math.min(15, Math.max(1,maxSeconds)) * 16000;
    let samples = 0;
    let cancelled = false;
    let finished = false;
    let noAudio = false;
    let mic: MicCapture | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let release!: () => void;
    const done = new Promise<void>((resolve) => { release = resolve; });
    const stop = () => { finished = true; release(); };
    const result = (async () => {
        try {
            mic = await startMicCapture({ onChunk: ({ pcm }) => {
                if (finished || cancelled) return;
                if (samples === 0) {
                    clearTimeout(timer);
                    timer = setTimeout(stop,maxSeconds*1000);
                    onListening?.();
                }
                const take = pcm.slice(0, maxSamples-samples);
                chunks.push(take); samples += take.length;
                if (samples >= maxSamples) stop();
            } });
            if (!cancelled && !finished) timer ??= setTimeout(() => { noAudio = true; stop(); },NO_AUDIO_MS);
            await done;
            if (noAudio) throw new MicError('busy', 'Micro đã mở nhưng không gửi âm thanh. Hãy kiểm tra micro rồi thử lại.');
            return cancelled ? null : concatInt16(chunks);
        } finally {
            clearTimeout(timer);
            await mic?.stop();
        }
    })();
    return { result, stop, abort: () => { cancelled = true; stop(); } };
}
