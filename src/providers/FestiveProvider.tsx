import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/** Decorative Christmas effects. Each one can be switched off; choices persist per device. */
export type FestiveEffect = 'snow' | 'santa' | 'lights';
export type FestiveSettings = Record<FestiveEffect, boolean>;

const KEY = 'englishai.festive';
const LEGACY_SNOW_KEY = 'englishai.snow';

type FestiveContext = FestiveSettings & { set: (effect: FestiveEffect, on: boolean) => void };

const Ctx = createContext<FestiveContext>({ snow: false, santa: false, lights: false, set: () => {} });

function reducedMotion() {
    return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function initial(): FestiveSettings {
    // With "reduce motion", every animation starts off (the user can still turn them on).
    const on = !reducedMotion();
    const defaults: FestiveSettings = { snow: on, santa: on, lights: on };
    try {
        const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<FestiveSettings> | null;
        const legacySnow = localStorage.getItem(LEGACY_SNOW_KEY);
        return {
            ...defaults,
            ...(legacySnow ? { snow: legacySnow === 'on' } : {}),
            ...(saved && typeof saved === 'object' ? saved : {}),
        };
    } catch {
        return defaults;
    }
}

export function FestiveProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState<FestiveSettings>(initial);
    const set = useCallback((effect: FestiveEffect, on: boolean) => {
        setSettings((current) => {
            const next = { ...current, [effect]: on };
            try {
                localStorage.setItem(KEY, JSON.stringify(next));
            } catch {
                /* storage unavailable */
            }
            return next;
        });
    }, []);
    const value = useMemo(() => ({ ...settings, set }), [settings, set]);
    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useFestive = () => useContext(Ctx);
