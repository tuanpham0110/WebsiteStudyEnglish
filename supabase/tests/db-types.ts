// Generates the supabase-js `Database` type from the schema the migrations build
// (no Supabase CLI login or network needed). `npm run db:types` writes it to
// shared/database.types.ts; a test fails when the file is out of date.
import type { PGlite } from '@electric-sql/pglite';

type PgType = { oid: number; typname: string; typtype: string; typcategory: string; typelem: number; typbasetype: number; typrelid: number; public: boolean };
type Column = { rel: string; name: string; type: number; notnull: boolean; hasdef: boolean; identity: string; generated: string };
type Relationship = { conname: string; rel: string; cols: string[]; ref: string; refcols: string[]; one: boolean };
type Fn = { name: string; strict: boolean; retset: boolean; rettype: number; argnames: string[] | null; argmodes: string[] | null; alltypes: number[] | null; argtypes: number[]; ndefaults: number };

const STRING = new Set(['text', 'varchar', 'bpchar', 'char', 'name', 'uuid', 'date', 'time', 'timetz', 'timestamp', 'timestamptz', 'interval', 'inet', 'cidr', 'citext', 'bytea', 'tsvector']);
const NUMBER = new Set(['int2', 'int4', 'int8', 'float4', 'float8', 'numeric', 'oid']);

export async function generateDbTypes(db: PGlite): Promise<string> {
    const types = new Map(
        (await db.query<PgType>(`
            select t.oid::int, t.typname, t.typtype, t.typcategory, t.typelem::int, t.typbasetype::int, t.typrelid::int,
                   n.nspname = 'public' as public
              from pg_type t join pg_namespace n on n.oid = t.typnamespace`)).rows.map((t) => [t.oid, t]),
    );
    const relations = (await db.query<{ oid: number; relname: string; relkind: string }>(`
        select c.oid::int, c.relname, c.relkind from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm') order by c.relname`)).rows;
    const tableNames = new Map(relations.map((r) => [r.oid, r]));
    const columns = (await db.query<Column>(`
        select c.relname as rel, a.attname as name, a.atttypid::int as type, a.attnotnull as notnull, a.atthasdef as hasdef,
               a.attidentity as identity, a.attgenerated as generated
          from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm') and a.attnum > 0 and not a.attisdropped
         order by c.relname, a.attnum`)).rows;
    const relationships = (await db.query<Relationship>(`
        select con.conname, c.relname as rel, rc.relname as ref,
               array(select a.attname::text from unnest(con.conkey) with ordinality k(n, o)
                       join pg_attribute a on a.attrelid = con.conrelid and a.attnum = k.n order by k.o) as cols,
               array(select a.attname::text from unnest(con.confkey) with ordinality k(n, o)
                       join pg_attribute a on a.attrelid = con.confrelid and a.attnum = k.n order by k.o) as refcols,
               exists (select 1 from pg_constraint u where u.conrelid = con.conrelid and u.contype in ('p', 'u')
                          and (select array_agg(x order by x) from unnest(u.conkey) x) = (select array_agg(x order by x) from unnest(con.conkey) x)) as one
          from pg_constraint con
          join pg_class c on c.oid = con.conrelid join pg_namespace n on n.oid = c.relnamespace
          join pg_class rc on rc.oid = con.confrelid join pg_namespace rn on rn.oid = rc.relnamespace
         where con.contype = 'f' and n.nspname = 'public' and rn.nspname = 'public'
         order by c.relname, con.conname`)).rows;
    // Only what the API roles can call (internal helpers are left out).
    const functions = (await db.query<Fn>(`
        select p.proname as name, p.proisstrict as strict, p.proretset as retset, p.prorettype::int as rettype, p.proargnames as argnames,
               p.proargmodes::text[] as argmodes, p.proallargtypes::int[] as alltypes, p.proargtypes::int[] as argtypes,
               p.pronargdefaults as ndefaults
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype
           and (has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('service_role', p.oid, 'execute'))
         order by p.proname, pg_get_function_identity_arguments(p.oid)`)).rows;
    const enums = (await db.query<{ name: string; labels: string[] }>(`
        select t.typname as name, array_agg(e.enumlabel::text order by e.enumsortorder) as labels
          from pg_enum e join pg_type t on t.oid = e.enumtypid join pg_namespace n on n.oid = t.typnamespace
         where n.nspname = 'public' group by t.typname order by t.typname`)).rows;

    const ts = (oid: number): string => {
        const t = types.get(oid);
        if (!t) return 'unknown';
        if (t.typtype === 'd') return ts(t.typbasetype);
        if (t.typtype === 'e') return t.public ? `Database['public']['Enums']['${t.typname}']` : 'string';
        if (t.typcategory === 'A') return `${ts(t.typelem)}[]`;
        if (t.typtype === 'c') {
            const rel = tableNames.get(t.typrelid);
            return rel ? `Database['public']['${rel.relkind === 'v' || rel.relkind === 'm' ? 'Views' : 'Tables'}']['${rel.relname}']['Row']` : 'Record<string, unknown>';
        }
        if (t.typname === 'bool') return 'boolean';
        if (NUMBER.has(t.typname)) return 'number';
        if (t.typname === 'json' || t.typname === 'jsonb') return 'Json';
        if (STRING.has(t.typname)) return 'string';
        if (t.typname === 'void') return 'undefined';
        if (t.typname === 'record') return 'Record<string, unknown>';
        return 'unknown';
    };
    const key = (name: string) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : `'${name}'`);
    const ind = (n: number) => '    '.repeat(n);
    const block = (entries: string[], depth: number) => (entries.length ? `{\n${entries.join('\n')}\n${ind(depth)}}` : '{\n' + ind(depth + 1) + '[_ in never]: never;\n' + ind(depth) + '}');

    const relEntry = (r: Relationship, depth: number) =>
        [
            `${ind(depth)}{`,
            `${ind(depth + 1)}foreignKeyName: '${r.conname}';`,
            `${ind(depth + 1)}columns: [${r.cols.map((c) => `'${c}'`).join(', ')}];`,
            `${ind(depth + 1)}isOneToOne: ${r.one};`,
            `${ind(depth + 1)}referencedRelation: '${r.ref}';`,
            `${ind(depth + 1)}referencedColumns: [${r.refcols.map((c) => `'${c}'`).join(', ')}];`,
            `${ind(depth)}},`,
        ].join('\n');

    const relationBlock = (rel: { relname: string; relkind: string }) => {
        const view = rel.relkind === 'v' || rel.relkind === 'm';
        const cols = columns.filter((c) => c.rel === rel.relname);
        const row = cols.map((c) => `${ind(5)}${key(c.name)}: ${ts(c.type)}${view || !c.notnull ? ' | null' : ''};`);
        const writable = (c: Column) => c.identity !== 'a' && c.generated === '';
        const insert = cols.map((c) =>
            writable(c)
                ? `${ind(5)}${key(c.name)}${!c.notnull || c.hasdef || c.identity === 'd' ? '?' : ''}: ${ts(c.type)}${c.notnull ? '' : ' | null'};`
                : `${ind(5)}${key(c.name)}?: never;`,
        );
        const update = cols.map((c) => (writable(c) ? `${ind(5)}${key(c.name)}?: ${ts(c.type)}${c.notnull ? '' : ' | null'};` : `${ind(5)}${key(c.name)}?: never;`));
        const rels = relationships.filter((r) => r.rel === rel.relname).map((r) => relEntry(r, 5));
        const parts = [`${ind(4)}Row: ${block(row, 4)};`];
        if (!view) parts.push(`${ind(4)}Insert: ${block(insert, 4)};`, `${ind(4)}Update: ${block(update, 4)};`);
        parts.push(`${ind(4)}Relationships: ${rels.length ? `[\n${rels.join('\n')}\n${ind(4)}]` : '[]'};`);
        return `${ind(3)}${key(rel.relname)}: {\n${parts.join('\n')}\n${ind(3)}};`;
    };

    /** `d`: indentation of the signature's closing brace. */
    const fnSignature = (f: Fn, d: number) => {
        const modes = f.argmodes ?? f.argtypes.map(() => 'i');
        const all = f.alltypes ?? f.argtypes;
        const names = f.argnames ?? [];
        const inputs = all.map((type, i) => ({ type, name: names[i] ?? `arg${i}`, mode: modes[i] })).filter((a) => a.mode === 'i' || a.mode === 'b' || a.mode === 'v');
        const outputs = all.map((type, i) => ({ type, name: names[i] ?? `col${i}`, mode: modes[i] })).filter((a) => a.mode === 't' || a.mode === 'o' || a.mode === 'b');
        const firstDefault = inputs.length - f.ndefaults;
        // Any argument of a non-STRICT function may be null (callers rely on it).
        const args = inputs.map((a, i) => `${ind(d + 2)}${key(a.name)}${i >= firstDefault ? '?' : ''}: ${ts(a.type)}${f.strict ? '' : ' | null'};`);
        let returns: string;
        if (outputs.length > 0 && (f.retset || outputs.length > 1)) {
            returns = `{\n${outputs.map((o) => `${ind(d + 3)}${key(o.name)}: ${ts(o.type)};`).join('\n')}\n${ind(d + 2)}}${f.retset ? '[]' : ''}`;
        } else {
            returns = `${ts(f.rettype)}${f.retset ? '[]' : ''}`;
        }
        return `{\n${ind(d + 1)}Args: ${args.length ? `{\n${args.join('\n')}\n${ind(d + 1)}}` : 'never'};\n${ind(d + 1)}Returns: ${returns};\n${ind(d)}}`;
    };
    const fnNames = [...new Set(functions.map((f) => f.name))];
    const fnBlocks = fnNames.map((name) => {
        const overloads = functions.filter((f) => f.name === name);
        return overloads.length > 1
            ? `${ind(3)}${key(name)}:\n${ind(4)}| ${overloads.map((f) => fnSignature(f, 4)).join(`\n${ind(4)}| `)};`
            : `${ind(3)}${key(name)}: ${fnSignature(overloads[0], 3)};`;
    });

    const tables = relations.filter((r) => r.relkind === 'r' || r.relkind === 'p').map(relationBlock);
    const views = relations.filter((r) => r.relkind === 'v' || r.relkind === 'm').map(relationBlock);
    const enumBlocks = enums.map((e) => `${ind(3)}${key(e.name)}: ${e.labels.map((l) => `'${l}'`).join(' | ')};`);
    const section = (name: string, entries: string[]) => `${ind(2)}${name}: ${entries.length ? `{\n${entries.join('\n')}\n${ind(2)}}` : `{\n${ind(3)}[_ in never]: never;\n${ind(2)}}`};`;

    return `// Generated by \`npm run db:types\` from supabase/migrations. Do not edit by hand.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
    public: {
${section('Tables', tables)}
${section('Views', views)}
${section('Functions', fnBlocks)}
${section('Enums', enumBlocks)}
${section('CompositeTypes', [])}
    };
};

type PublicSchema = Database['public'];
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T];
`;
}
