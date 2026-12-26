import { describe, expect, it } from 'vitest';
import { fold, searchItems } from './search';

const items = [
    { label: 'Sổ lỗi sai', keywords: 'mistakes' },
    { label: 'Đọc', keywords: 'reading' },
    { label: 'Bài học hôm nay' },
    { label: 'Hồ sơ' },
    { label: 'Học từ vựng', keywords: 'vocabulary' },
];
const labels = (q: string) => searchItems(items, q).map((i) => i.label);

describe('searchItems', () => {
    it('ignores case and Vietnamese diacritics', () => {
        expect(fold('  Từ  VỰNG Đọc ')).toBe('tu vung doc');
        expect(labels('doc')).toEqual(['Đọc']);
        expect(labels('SỔ LỖI')).toEqual(['Sổ lỗi sai']);
    });
    it('matches keywords and needs every word', () => {
        expect(labels('vocab')).toEqual(['Học từ vựng']);
        expect(labels('học vựng')).toEqual(['Học từ vựng']);
        expect(labels('học xyz')).toEqual([]);
    });
    it('puts labels that start with the query first', () => expect(labels('ho')).toEqual(['Hồ sơ', 'Học từ vựng', 'Bài học hôm nay']));
    it('lists the first items for an empty query', () => expect(searchItems(items, ' ', 2)).toEqual(items.slice(0, 2)));
});
