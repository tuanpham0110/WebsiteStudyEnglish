/** Lower case without Vietnamese diacritics, so "tu vung" finds "Từ vựng". */
export const fold = (text: string) =>
    text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();

/**
 * Items whose text contains every word of the query, best first: label starts with
 * the query, then a word of the label does, then anywhere. Ties keep their order.
 */
export function searchItems<T extends { label: string; keywords?: string }>(items: T[], query: string, limit = 8): T[] {
    const q = fold(query);
    if (!q) return items.slice(0, limit);
    const words = q.split(' ');
    return items
        .map((item) => {
            const label = fold(item.label);
            const text = `${label} ${fold(item.keywords ?? '')}`;
            if (!words.every((w) => text.includes(w))) return { item, score: -1 };
            return { item, score: label.startsWith(q) ? 3 : ` ${label}`.includes(` ${q}`) ? 2 : label.includes(q) ? 1 : 0 };
        })
        .filter((r) => r.score >= 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map((r) => r.item);
}
