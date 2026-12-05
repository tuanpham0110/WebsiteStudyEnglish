import { describe, expect, it, vi } from 'vitest';
import { fetchAllPages } from './paging';

const table = Array.from({ length: 2500 }, (_, i) => i);
const ranged = (rows: number[]) => vi.fn(async (from: number, to: number) => ({ data: rows.slice(from, to + 1), error: null }));

describe('fetchAllPages', () => {
    it('reads past the per-request row cap', async () => {
        const page = ranged(table);
        expect(await fetchAllPages(page)).toEqual(table);
        expect(page.mock.calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
    });

    it('stops after one request for a small result', async () => {
        const page = ranged([1, 2, 3]);
        expect(await fetchAllPages(page)).toEqual([1, 2, 3]);
        expect(page).toHaveBeenCalledTimes(1);
    });

    it('asks once more when the last page is exactly full', async () => {
        const page = ranged(table.slice(0, 2000));
        expect(await fetchAllPages(page)).toHaveLength(2000);
        expect(page).toHaveBeenCalledTimes(3);
    });

    it('throws the query error instead of returning a partial list', async () => {
        const page = vi.fn(async (from: number) => (from === 0 ? { data: table.slice(0, 1000), error: null } : { data: null, error: { message: 'timeout' } }));
        await expect(fetchAllPages(page)).rejects.toThrow('timeout');
    });

    it('stops at the safety limit', async () => {
        const page = ranged(table);
        expect(await fetchAllPages(page, { pageSize: 100, maxRows: 300 })).toHaveLength(300);
    });
});
