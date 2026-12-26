// Adds the rows of content/*.mjs that the live database does not have yet, through the REST API
// (same result as running the content migrations). Never changes or deletes an existing row.
//   npm run content:load              show what is missing
//   npm run content:load -- --write   insert it
import { createClient } from '@supabase/supabase-js';
import { content } from './content-rows.mjs';
import { loadEnv } from './load-env.mjs';

const env = loadEnv();
if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    console.error('SUPABASE_URL and SUPABASE_SECRET_KEY are required (env or .dev.vars).');
    process.exit(2);
}
const write = process.argv.includes('--write');
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const CHUNK = 200;

for (const [table, key] of [['lessons', 'id'], ['exercises', 'id'], ['vocabulary', 'slug']]) {
    const rows = content[table];
    const present = new Set();
    for (let i = 0; i < rows.length; i += CHUNK) {
        const { data } = await db.from(table).select(key).in(key, rows.slice(i, i + CHUNK).map((r) => r[key])).throwOnError();
        data.forEach((r) => present.add(r[key]));
    }
    const missing = rows.filter((r) => !present.has(r[key]));
    console.log(`${table}: ${present.size} present, ${missing.length} missing`);
    if (!write) continue;
    for (let i = 0; i < missing.length; i += CHUNK) {
        await db.from(table).upsert(missing.slice(i, i + CHUNK), { onConflict: key, ignoreDuplicates: true }).throwOnError();
    }
    if (missing.length) console.log(`  inserted ${missing.length}`);
}
if (!write) console.log('Dry run. Add --write to insert the missing rows.');
