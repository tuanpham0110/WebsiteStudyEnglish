// After a deploy, an open tab may request code chunks that no longer exist.
// Vite reports this with a cancelable `vite:preloadError` event.

const KEY = 'englishai.chunkReloadAt';
const LOOP_GUARD_MS = 30_000;

/** Error messages of a failed dynamic import (Chrome, Firefox, Safari) or CSS preload. */
export const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|Loading chunk|Unable to preload CSS|module script/i;

/**
 * Reload once to pick up the new version. If the page was already reloaded for this
 * moments ago, let the error reach the route error page instead of looping.
 */
export function installChunkReload(win: Window = window, storage: Pick<Storage, 'getItem' | 'setItem'> = sessionStorage, now = Date.now) {
    win.addEventListener('vite:preloadError', (event) => {
        let last = 0;
        try {
            last = Number(storage.getItem(KEY)) || 0;
        } catch {
            /* storage unavailable */
        }
        if (now() - last < LOOP_GUARD_MS) return;
        try {
            storage.setItem(KEY, String(now()));
        } catch {
            /* storage unavailable: still reload once */
        }
        event.preventDefault();
        win.location.reload();
    });
}
