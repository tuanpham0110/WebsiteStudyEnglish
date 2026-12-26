import { expect, it } from 'vitest';
import { dayIn } from './format';

it('dayIn gives the calendar day in the learner time zone', () => {
    expect(dayIn('Asia/Ho_Chi_Minh', '2026-12-26T18:00:00Z')).toBe('2026-12-27');
    expect(dayIn('UTC', '2026-12-26T18:00:00Z')).toBe('2026-12-26');
    expect(dayIn('Not/AZone', '2026-12-26T12:00:00Z')).toMatch(/^2026-12-2[67]$/);
});
