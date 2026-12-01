import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

const KEY = 'englishai.snow';

type SnowContext = { enabled: boolean; toggle: () => void };
const Ctx = createContext<SnowContext>({ enabled: false, toggle: () => {} });

function initial(): boolean {
    try {
        const saved = localStorage.getItem(KEY);
        if (saved === 'on') return true;
        if (saved === 'off') return false;
    } catch {
        /* storage unavailable */
    }
    // Respect "reduce motion": snow starts off, but the user can still turn it on.
    return !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/** Decorative falling snow, on by default; the choice is remembered on this device. */
export function SnowProvider({ children }: { children: ReactNode }) {
    const [enabled, setEnabled] = useState(initial);
    const toggle = useCallback(() => {
        setEnabled((value) => {
            const next = !value;
            try {
                localStorage.setItem(KEY, next ? 'on' : 'off');
            } catch {
                /* ignore */
            }
            return next;
        });
    }, []);
    const value = useMemo(() => ({ enabled, toggle }), [enabled, toggle]);
    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSnow = () => useContext(Ctx);
