// Post-deploy smoke test against the live site.
//   npm run smoke:prod                      (PROD_URL defaults to https://englishai-pdt.pages.dev)
// Creates a temporary confirmed user with the secret key, exercises chat + correction,
// realtime and fallback speaking sessions, the voice-time reservation and the request
// size limit, then deletes the user. Uses a few Gemini free-tier requests and one
// realtime token (the token is never printed).
import { createClient } from '@supabase/supabase-js';
import { loadEnv, report } from './load-env.mjs';

const env = loadEnv();
const SITE = (env.PROD_URL || 'https://englishai-pdt.pages.dev').replace(/\/+$/, '');
if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY || !env.SUPABASE_SECRET_KEY) {
    console.error('SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY / SUPABASE_SECRET_KEY are required (env or .dev.vars).');
    process.exit(2);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, opts);
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });

const health = await fetch(`${SITE}/api/health`).then((r) => r.json()).catch(() => null);
check('health: database and AI enabled', health?.ok && health.features?.aiText, JSON.stringify(health?.features ?? null));

const email = `smoke-${Date.now()}@example.com`;
const password = crypto.randomUUID();
const { data: created, error: createError } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
if (createError) {
    console.error(`Could not create the temporary user: ${createError.message}`);
    process.exit(1);
}
const uid = created.user.id;

try {
    const client = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, opts);
    const { data: signIn, error: signInError } = await client.auth.signInWithPassword({ email, password });
    if (signInError) throw signInError;
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${signIn.session.access_token}` };
    const post = (path, body) => fetch(`${SITE}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });

    const chat = await (await post('/api/chat/stream', { message: 'I go to school yesterday.', mode: 'conversation_partner', level: 'A2', autoCorrect: true, explanationLanguage: 'vi' })).text();
    const correction = chat.split('\n').find((l) => l.startsWith('data:') && l.includes('"correction"'));
    check('chat streams and ends with done', /event: done/.test(chat) && !/event: error/.test(chat));
    check('grammar correction', correction, correction ? JSON.parse(correction.slice(5)).correction.corrected : 'missing');

    // Mistake notebook: the correction above and a wrong exercise answer become cards (read through RLS).
    const { data: exercise } = await client.from('exercises').select('id, lesson_id').eq('type', 'multiple_choice').limit(1).maybeSingle();
    if (exercise) {
        const { error: attemptError } = await client
            .from('exercise_attempts')
            .insert({ user_id: uid, exercise_id: exercise.id, lesson_id: exercise.lesson_id, skill: 'grammar', answer: { index: -1 }, is_correct: false });
        if (attemptError) throw attemptError;
    }
    const { data: cards } = await client.from('mistake_cards').select('message_id, exercise_id, messages(correction)');
    const fromChat = (cards ?? []).filter((c) => c.message_id && c.messages?.correction?.hasErrors).length;
    const fromExercise = (cards ?? []).filter((c) => c.exercise_id === exercise?.id).length;
    check('mistake cards from chat and exercise', (!correction || fromChat === 1) && exercise && fromExercise === 1, `chat ${fromChat}, exercise ${fromExercise}`);

    const voice = { transport: 'realtime', level: 'A2', topic: 'Free talk', voice: 'Kore' };
    const rt = await post('/api/speaking/sessions', voice);
    const rj = await rt.json();
    check('realtime session issues a token', rt.status === 200 && rj.token, `HTTP ${rt.status}${rj.error ? ` ${rj.error.message}` : ''}`);
    if (rj.sessionId) {
        const second = await post('/api/speaking/sessions', voice);
        check('second realtime session refused while the lease is active', second.status !== 200, `HTTP ${second.status}`);
        const end = await post(`/api/speaking/sessions/${rj.sessionId}/end`, { status: 'completed', transcript: [{ role: 'assistant', text: 'Hi!' }, { role: 'user', text: 'Hello there.' }] });
        check('realtime session ends', end.status === 200, `HTTP ${end.status}`);
        const { data: lines } = await admin.from('speaking_transcripts').select('seq').eq('session_id', rj.sessionId);
        check('transcript saved', (lines ?? []).length === 2, `${(lines ?? []).length} lines`);
        const { data: usage } = await admin.from('usage_logs').select('units, meta').eq('user_id', uid).eq('kind', 'voice_seconds');
        const reserved = (usage ?? []).filter((u) => u.meta?.session_id === rj.sessionId);
        check('voice time reserved once, not refunded', reserved.length === 1 && reserved[0].units === rj.maxSeconds, `${reserved.length} row(s), ${reserved[0]?.units ?? 0}s`);
    }

    const fb = await post('/api/speaking/sessions', { transport: 'fallback', level: 'A2', topic: 'Free talk' });
    const fj = await fb.json();
    check('fallback session created', fb.status === 200 && fj.sessionId, `HTTP ${fb.status}`);
    if (fj.sessionId) {
        const turn = await post(`/api/speaking/sessions/${fj.sessionId}/turn`, { text: 'I like reading books in the evening.' });
        const tj = await turn.json();
        check('fallback turn gets an AI reply', turn.status === 200 && tj.reply, `HTTP ${turn.status}`);
        const end = await post(`/api/speaking/sessions/${fj.sessionId}/end`, { status: 'completed' });
        check('fallback session ends', end.status === 200, `HTTP ${end.status}`);
    }

    const big = await fetch(`${SITE}/api/ai/assist`, { method: 'POST', headers, body: JSON.stringify({ task: 'translate', text: 'x'.repeat(20_000), level: 'A2', explanationLanguage: 'vi' }) });
    check('oversized request rejected (413)', big.status === 413, `HTTP ${big.status}`);
} catch (error) {
    check('smoke run', false, error instanceof Error ? error.message : String(error));
} finally {
    const { error } = await admin.auth.admin.deleteUser(uid);
    check('temporary user deleted', !error, error?.message ?? '');
}

report(results);
