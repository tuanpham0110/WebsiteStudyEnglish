import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useScriptPlayer } from './useScriptPlayer';

type FakeUtterance = { text: string; rate: number; onend: (() => void) | null };
let spoken: FakeUtterance[] = [];

beforeEach(() => {
    vi.useFakeTimers();
    spoken = [];
    const voice = { lang: 'en-US', name: 'Test', voiceURI: 'test', localService: true };
    vi.stubGlobal('speechSynthesis', { getVoices: () => [voice], speak: (u: FakeUtterance) => spoken.push(u), cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal('SpeechSynthesisUtterance', class { onend = null; rate = 1; constructor(public text: string) {} });
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

it('uses a speed changed during playback from the next line on', () => {
    const lines = [{ speaker: 'A', text: 'One.' }, { speaker: 'B', text: 'Two.' }];
    const hook = renderHook(({ rate }) => useScriptPlayer(lines, { rate }), { initialProps: { rate: 1 } });
    act(() => hook.result.current.play());
    hook.rerender({ rate: 0.75 });
    act(() => {
        spoken[0].onend?.();
        vi.advanceTimersByTime(400);
    });
    hook.unmount();
    expect(spoken.map((u) => [u.text, u.rate])).toEqual([['One.', 1], ['Two.', 0.75]]);
});
