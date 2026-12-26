import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('no long-lived cache rule for paths where a missing file becomes index.html', () => {
    const cacheRules = readFileSync('public/_headers', 'utf8')
        .split(/\r?\n/)
        .filter((line) => /^\s+Cache-Control:/i.test(line));
    expect(cacheRules.length).toBeGreaterThan(0);
    for (const rule of cacheRules) {
        expect(rule).not.toContain('immutable');
        expect(Number(/max-age=(\d+)/.exec(rule)?.[1] ?? 0)).toBeLessThanOrEqual(3600);
    }
});
