import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { SEASON_CHOICES, seasonOf, type Season, type SeasonChoice } from '@/lib/season';

/**
 * Decorative effects, named after their Christmas version (the saved keys): `snow` is
 * whatever falls (snow, blossom petals), `santa` the companion that follows the pointer
 * (sleigh, swallow), `lights` the string under headers. Choices persist per device.
 */
export type FestiveEffect = 'snow' | 'santa' | 'lights';
export type FestiveSettings = Record<FestiveEffect, boolean>;

const KEY = 'englishai.festive';
const SEASON_KEY = 'englishai.season';
const LEGACY_SNOW_KEY = 'englishai.snow';

type FestiveContext = FestiveSettings & {
    set: (effect: FestiveEffect, on: boolean) => void;
    /** The season on screen. */
    season: Season;
    /** The learner's setting: 'auto' follows the calendar. */
    seasonChoice: SeasonChoice;
    setSeason: (choice: SeasonChoice) => void;
};

const Ctx = createContext<FestiveContext>({ snow: false, santa: false, lights: false, set: () => {}, season: 'none', seasonChoice: 'auto', setSeason: () => {} });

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

function initialChoice(): SeasonChoice {
    try {
        const saved = localStorage.getItem(SEASON_KEY) as SeasonChoice | null;
        return saved && SEASON_CHOICES.includes(saved) ? saved : 'auto';
    } catch {
        return 'auto';
    }
}

function save(key: string, value: string) {
    try {
        localStorage.setItem(key, value);
    } catch {
        /* storage unavailable */
    }
}

export function FestiveProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState<FestiveSettings>(initial);
    const [seasonChoice, setSeasonChoice] = useState<SeasonChoice>(initialChoice);
    const season = seasonChoice === 'auto' ? seasonOf() : seasonChoice;

    // Colours and backgrounds in index.css switch on this attribute.
    useLayoutEffect(() => {
        document.documentElement.dataset.season = season;
    }, [season]);

    const set = useCallback((effect: FestiveEffect, on: boolean) => {
        setSettings((current) => {
            const next = { ...current, [effect]: on };
            save(KEY, JSON.stringify(next));
            return next;
        });
    }, []);
    const setSeason = useCallback((choice: SeasonChoice) => {
        setSeasonChoice(choice);
        save(SEASON_KEY, choice);
    }, []);
    const value = useMemo(() => ({ ...settings, set, season, seasonChoice, setSeason }), [settings, set, season, seasonChoice, setSeason]);
    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useFestive = () => useContext(Ctx);
