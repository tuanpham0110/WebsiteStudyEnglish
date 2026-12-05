/** Most rows PostgREST returns for one request (Supabase's default `max_rows`). */
export const MAX_ROWS_PER_REQUEST = 1000;

type PageResult<T> = { data: T[] | null; error: { message: string } | null };

/**
 * Read every row of a query, one range request at a time. `page(from, to)` must
 * sort by a unique key (add a tie-breaker column), or rows repeat or go missing
 * between pages. `maxRows` only guards against a runaway loop.
 */
export async function fetchAllPages<T>(
    page: (from: number, to: number) => PromiseLike<PageResult<T>>,
    { pageSize = MAX_ROWS_PER_REQUEST, maxRows = 50_000 }: { pageSize?: number; maxRows?: number } = {},
): Promise<T[]> {
    const rows: T[] = [];
    for (let from = 0; from < maxRows; from += pageSize) {
        const { data, error } = await page(from, from + pageSize - 1);
        if (error) throw new Error(error.message);
        rows.push(...(data ?? []));
        if (!data || data.length < pageSize) break;
    }
    return rows;
}
