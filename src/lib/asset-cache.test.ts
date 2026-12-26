import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('no long-lived cache rule for paths where a missing file becomes index.html', () => {
    const rules = readFileSync('public/_headers', 'utf8')
        .split(/\r?\n/)
        .filter((line) => !line.startsWith('#'))
        .join('\n');
    expect(rules).not.toMatch(/immutable|max-age=\d{5,}(?!; includeSubDomains)/);
});
