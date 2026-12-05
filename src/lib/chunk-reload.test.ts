import { describe, expect, it, vi } from 'vitest';
import { CHUNK_ERROR, installChunkReload } from './chunk-reload';

function setup(now: number) {
    const target = new EventTarget();
    const reload = vi.fn();
    const win = Object.assign(target, { location: { reload } }) as unknown as Window;
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    let clock = now;
    installChunkReload(win, storage, () => clock);
    const fire = () => {
        const event = new Event('vite:preloadError', { cancelable: true });
        target.dispatchEvent(event);
        return event.defaultPrevented;
    };
    return { reload, fire, advance: (ms: number) => (clock += ms) };
}

describe('chunk reload after a deploy', () => {
    it('reloads once, then lets a repeated failure reach the error page', () => {
        const t = setup(1_000_000);
        expect(t.fire()).toBe(true);
        expect(t.reload).toHaveBeenCalledTimes(1);
        // Still failing right after the reload: no loop.
        expect(t.fire()).toBe(false);
        expect(t.reload).toHaveBeenCalledTimes(1);
        // A later deploy may reload again.
        t.advance(31_000);
        expect(t.fire()).toBe(true);
        expect(t.reload).toHaveBeenCalledTimes(2);
    });

    it('recognises dynamic import failures in every major browser', () => {
        for (const message of [
            'Failed to fetch dynamically imported module: https://x/assets/a.js', // Chrome
            'error loading dynamically imported module: https://x/assets/a.js', // Firefox
            'Importing a module script failed.', // Safari
            'Unable to preload CSS for /assets/a.css',
        ]) {
            expect(CHUNK_ERROR.test(message)).toBe(true);
        }
        expect(CHUNK_ERROR.test('Cannot read properties of undefined')).toBe(false);
    });
});
