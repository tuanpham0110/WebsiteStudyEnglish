import { describe, expect, it } from 'vitest';
import { seasonMessage } from './SeasonBanner';

describe('Christmas countdown', () => {
    it('counts down to 25 December in local time', () => {
        expect(seasonMessage('christmas', new Date(2026, 11, 1, 9))?.title).toBe('Còn 24 ngày nữa là Giáng sinh');
        expect(seasonMessage('christmas', new Date(2026, 11, 24, 23, 30))?.title).toBe('Đêm nay là đêm Giáng sinh');
        expect(seasonMessage('christmas', new Date(2026, 11, 25, 0, 5))?.title).toBe('Giáng sinh vui vẻ!');
    });

    it('has nothing to announce out of season', () => {
        // The theme can be picked by hand at any time of the year.
        expect(seasonMessage('christmas', new Date(2026, 10, 30))).toBeNull();
        expect(seasonMessage('christmas', new Date(2026, 11, 28))).toBeNull();
        expect(seasonMessage('tet', new Date(2027, 6, 1))).toBeNull();
        expect(seasonMessage('none', new Date(2026, 11, 25))).toBeNull();
    });
});
