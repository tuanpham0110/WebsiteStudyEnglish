import { describe, expect, it } from 'vitest';
import { seasonMessage } from './ChristmasBanner';

describe('Christmas countdown', () => {
    it('counts down through December in local time', () => {
        expect(seasonMessage(new Date(2026, 11, 1, 9))).toMatchObject({ title: 'Còn 24 ngày nữa là Giáng sinh', days: 24 });
        expect(seasonMessage(new Date(2026, 11, 24, 23, 30))?.title).toBe('Đêm nay là đêm Giáng sinh');
        expect(seasonMessage(new Date(2026, 11, 25, 0, 5))?.title).toBe('Giáng sinh vui vẻ!');
        expect(seasonMessage(new Date(2026, 11, 31))?.title).toBe('Chúc mừng năm mới sắp đến');
    });

    it('stays hidden outside December', () => {
        expect(seasonMessage(new Date(2026, 10, 30))).toBeNull();
        expect(seasonMessage(new Date(2027, 0, 2))).toBeNull();
    });
});
