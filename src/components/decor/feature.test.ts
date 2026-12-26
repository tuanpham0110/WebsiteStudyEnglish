import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ADMIN_ITEM, NAV_SECTIONS, TET_ITEM } from '@/components/layout/nav';
import { featureOf } from './feature';

const css = readFileSync('src/index.css', 'utf8');
const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const onWhite = (hex: string) => 1.05 / (luminance(hex) + 0.05);

describe('section colours', () => {
    it('every page of the menu has its own section', () => {
        const items = [...NAV_SECTIONS.flatMap((s) => s.items), TET_ITEM, ADMIN_ITEM];
        const features = items.map((i) => featureOf(i.to));
        expect(new Set(features).size).toBe(items.length);
        for (const f of features) expect(css, f).toContain(`[data-feature='${f}']`);
    });

    it('sub-pages keep the section, unknown pages fall back to home', () => {
        expect(featureOf('/app/grammar/present-perfect')).toBe('grammar');
        expect(featureOf('/app/nothing')).toBe('home');
        expect(featureOf('/login')).toBe('home');
    });

    it('white text stays readable on every strong colour', () => {
        const strong = [...css.matchAll(/--(?:f0|f1|l1): (#[0-9a-f]{6})/g)].map((m) => m[1]);
        expect(strong.length).toBeGreaterThan(30);
        for (const hex of strong) expect(onWhite(hex), hex).toBeGreaterThanOrEqual(4.5);
    });
});
