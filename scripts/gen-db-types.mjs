// Writes shared/database.types.ts from the migrations (runs them on PGlite).
// Usage: npm run db:types
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createTestDb } from '../supabase/tests/harness.ts';
import { generateDbTypes } from '../supabase/tests/db-types.ts';

const out = join(import.meta.dirname, '..', 'shared', 'database.types.ts');
const db = await createTestDb();
try {
    writeFileSync(out, await generateDbTypes(db));
    console.log(`Wrote ${out}`);
} finally {
    await db.close();
}
