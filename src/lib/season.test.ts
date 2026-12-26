import { describe, expect, it } from 'vitest';
import { currentTet, lunarYear, seasonOf, tetMessage } from './season';

const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h);

/** Time of the new moon closest to `ms` (Meeus, Astronomical Algorithms ch. 49, main terms; good to a few minutes). */
function newMoonNear(ms: number) {
    const k = Math.round(((ms / 86_400_000 + 2440587.5 - 2451550.09766) / 29.530588861));
    const T = k / 1236.85;
    const sin = (deg: number) => Math.sin((deg * Math.PI) / 180);
    const E = 1 - 0.002516 * T;
    const M = 2.5534 + 29.1053567 * k;
    const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T;
    const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T;
    const O = 124.7746 - 1.56375588 * k;
    const jde =
        2451550.09766 + 29.530588861 * k + 0.00015437 * T * T -
        0.4072 * sin(Mp) + 0.17241 * E * sin(M) + 0.01608 * sin(2 * Mp) + 0.01039 * sin(2 * F) +
        0.00739 * E * sin(Mp - M) - 0.00514 * E * sin(Mp + M) + 0.00208 * E * E * sin(2 * M) -
        0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F) + 0.00056 * E * sin(2 * Mp + M) -
        0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F) -
        0.00024 * E * sin(2 * Mp - M) - 0.00017 * sin(O);
    return (jde - 2440587.5) * 86_400_000 - 72_000; // about 72 s from dynamical to universal time
}

describe('season by date', () => {
    it('is Christmas until the 25th, then Tết until rằm tháng Giêng', () => {
        expect(seasonOf(at(2026, 11, 30))).toBe('none');
        expect(seasonOf(at(2026, 12, 1))).toBe('christmas');
        expect(seasonOf(at(2026, 12, 25, 23))).toBe('christmas');
        expect(seasonOf(at(2026, 12, 26, 0))).toBe('tet');
        expect(seasonOf(at(2027, 2, 20))).toBe('tet'); // rằm
        expect(seasonOf(at(2027, 2, 21))).toBe('none');
        expect(seasonOf(at(2027, 7, 1))).toBe('none');
    });

    it('covers the whole wait even when Tết is late, and stops when no date is known', () => {
        expect(seasonOf(at(2033, 12, 26))).toBe('tet'); // Tết 19/02/2034
        expect(seasonOf(at(2036, 1, 10))).toBe('none');
        expect(currentTet(at(2036, 1, 10))).toBeNull();
    });
});

describe('lunar calendar', () => {
    it('names the year', () => {
        expect(lunarYear(2027)).toMatchObject({ name: 'Đinh Mùi', animal: { vi: 'Dê' } });
        expect(lunarYear(2026).name).toBe('Bính Ngọ');
        expect(lunarYear(2035)).toMatchObject({ name: 'Ất Mão', animal: { vi: 'Mèo', en: 'Cat' } });
    });

    it('starts every year on the day of the new moon in Hà Nội (UTC+7)', () => {
        for (let year = 2026; year <= 2035; year++) {
            const { date } = currentTet(at(year, 1, 1))!;
            const hanoi = new Date(newMoonNear(Date.UTC(year, date.getMonth(), date.getDate(), 5)) + 7 * 3_600_000);
            expect([year, hanoi.getUTCMonth(), hanoi.getUTCDate()]).toEqual([year, date.getMonth(), date.getDate()]);
        }
    });

    it('is the first lunar month, within a day of the Chinese New Year', () => {
        const chinese = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', timeZone: 'UTC' });
        for (let year = 2026; year <= 2035; year++) {
            const { date } = currentTet(at(year, 1, 1))!;
            expect([year, chinese.format(Date.UTC(year, date.getMonth(), date.getDate() + 2))]).toEqual([year, '1']);
        }
    });
});

describe('Tết banner', () => {
    const message = (...d: Parameters<typeof at>) => tetMessage(currentTet(at(...d))!);
    it('counts down by calendar day, whatever the hour', () => {
        expect(message(2026, 12, 26, 0).title).toBe('Còn 42 ngày nữa là Tết Đinh Mùi 2027');
        expect(message(2026, 12, 26, 23).title).toBe('Còn 42 ngày nữa là Tết Đinh Mùi 2027');
        expect(message(2027, 2, 5, 23).title).toBe('Đêm nay là giao thừa');
    });
    it('greets on the first days and through January of the lunar year', () => {
        expect(message(2027, 2, 6, 0)).toMatchObject({ eyebrow: 'Mùng 1 Tết', title: 'Chúc mừng năm mới Đinh Mùi!' });
        expect(message(2027, 2, 8).eyebrow).toBe('Mùng 3 Tết');
        expect(message(2027, 2, 9).eyebrow).toBe('Mùng 4 tháng Giêng');
        expect(message(2027, 2, 20).eyebrow).toBe('Ngày 15 tháng Giêng');
    });
});
