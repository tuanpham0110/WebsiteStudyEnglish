// "Hái lộc": one lucky envelope a day, remembered on this device.
import { dayKey } from '@/features/daily/plan';
import { LUCKS, type Luck } from './content';

/** Calendar day (Vietnam) → id of the saying found that day. */
export type LuckLog = Record<string, string>;
type Store = Pick<Storage, 'getItem' | 'setItem'>;

const key = (userId: string) => `englishai.tet-luck.v1.${userId}`;
const byId = new Map(LUCKS.map((l) => [l.id, l]));

export function readLucks(userId: string, storage: Pick<Storage, 'getItem'> = localStorage): LuckLog {
    try {
        const saved = JSON.parse(storage.getItem(key(userId)) ?? '{}') as unknown;
        if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
        return Object.fromEntries(Object.entries(saved).filter(([day, id]) => /^\d{4}-\d\d-\d\d$/.test(day) && typeof id === 'string' && byId.has(id)));
    } catch {
        return {};
    }
}

export const luckOf = (log: LuckLog, day = dayKey()): Luck | null => byId.get(log[day] ?? '') ?? null;

/** Sayings found so far, newest first, each once. */
export function collection(log: LuckLog): Luck[] {
    const ids = Object.keys(log).sort().reverse().map((day) => log[day]);
    return [...new Set(ids)].map((id) => byId.get(id)!);
}

/** Open an envelope: a saying not found before (until all are found). A second pick on the same day returns the first. */
export function openEnvelope(userId: string, storage: Store = localStorage, now = new Date(), random = Math.random): LuckLog {
    const log = readLucks(userId, storage);
    const day = dayKey(now);
    if (log[day]) return log;
    const found = new Set(Object.values(log));
    const fresh = LUCKS.filter((l) => !found.has(l.id));
    const pool = fresh.length ? fresh : LUCKS;
    const next = { ...log, [day]: pool[Math.floor(random() * pool.length)].id };
    try {
        storage.setItem(key(userId), JSON.stringify(next));
    } catch {
        /* private mode: shown now, not remembered */
    }
    return next;
}

/** The right meaning among three others, in an order fixed by the saying. */
export function meaningChoices(luck: Luck): string[] {
    const at = LUCKS.indexOf(luck);
    const others = [5, 11, 17].map((step) => LUCKS[(at + step) % LUCKS.length].vi);
    others.splice(at % 4, 0, luck.vi);
    return others;
}
