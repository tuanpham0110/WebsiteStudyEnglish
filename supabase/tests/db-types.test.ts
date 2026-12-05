import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { generateDbTypes } from './db-types';
import { createTestDb, type Db } from './harness';

let db: Db;
beforeAll(async () => {
    db = await createTestDb();
});
afterAll(async () => {
    await db?.close();
});

it('shared/database.types.ts matches the migrations (run `npm run db:types` after changing them)', async () => {
    const committed = readFileSync(join(import.meta.dirname, '..', '..', 'shared', 'database.types.ts'), 'utf8').replace(/\r\n/g, '\n');
    expect(committed).toBe(await generateDbTypes(db));
});
