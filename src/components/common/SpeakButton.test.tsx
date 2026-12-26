import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpeakButton } from './SpeakButton';

vi.mock('@/hooks/useUserData', () => ({ useLearnerContext: () => ({ ttsRate: 1, ttsVoice: null }) }));

class Utterance {
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(public text: string) {}
}

/** Like browsers: cancelling an utterance fires its `error` event later, not synchronously. */
function fakeSynth() {
    let current: Utterance | null = null;
    return {
        getVoices: () => [],
        speak: (u: Utterance) => void (current = u),
        cancel: vi.fn(() => {
            const stopped = current;
            current = null;
            if (stopped) setTimeout(() => stopped.onerror?.(), 0);
        }),
        playing: () => current?.text ?? null,
    };
}

describe('SpeakButton', () => {
    let synth: ReturnType<typeof fakeSynth>;
    beforeEach(() => {
        synth = fakeSynth();
        vi.stubGlobal('speechSynthesis', synth);
        vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
    });
    afterEach(() => vi.unstubAllGlobals());

    it('starting a second button does not silence it when the first one stops', async () => {
        const user = userEvent.setup();
        render(
            <>
                <SpeakButton text="first" label="A" />
                <SpeakButton text="second" label="B" />
            </>,
        );
        await user.click(screen.getByRole('button', { name: 'A' }));
        await user.click(screen.getByRole('button', { name: 'B' }));
        await act(() => new Promise((r) => setTimeout(r, 20)));
        expect(synth.playing()).toBe('second');
        expect(screen.getByRole('button', { name: 'A' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Dừng đọc' })).toBeInTheDocument();
    });

    it('stops reading when it leaves the page', async () => {
        const user = userEvent.setup();
        const view = render(<SpeakButton text="first" label="A" />);
        await user.click(screen.getByRole('button', { name: 'A' }));
        view.unmount();
        expect(synth.playing()).toBeNull();
    });
});
