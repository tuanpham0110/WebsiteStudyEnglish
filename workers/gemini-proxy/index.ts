// Gemini egress Worker. The Pages Functions run at the Cloudflare data center nearest
// the visitor; for Vietnamese visitors that is often Hong Kong, where the Gemini API
// rejects requests ("User location is not supported"). This Worker is pinned to a US
// region (see wrangler.toml [placement]) and only forwards calls to the Gemini REST API.
//
// It has no public route (workers_dev = false): it is reachable only through the
// GEMINI_PROXY service binding of the englishai-pdt Pages project.

const UPSTREAM = 'https://generativelanguage.googleapis.com';
const ALLOWED_PATH = /^\/(v1beta|v1alpha|v1)\/[A-Za-z0-9_./:-]+$/;
const FORWARD_HEADERS = ['content-type', 'accept', 'x-goog-api-key'];

export default {
    async fetch(request: Request): Promise<Response> {
        const url = new URL(request.url);
        if (request.method !== 'POST' && request.method !== 'GET') return new Response('method not allowed', { status: 405 });
        if (!ALLOWED_PATH.test(url.pathname)) return new Response('not found', { status: 404 });

        const headers = new Headers();
        for (const name of FORWARD_HEADERS) {
            const value = request.headers.get(name);
            if (value) headers.set(name, value);
        }
        const upstream = await fetch(`${UPSTREAM}${url.pathname}${url.search}`, {
            method: request.method,
            headers,
            body: request.method === 'POST' ? request.body : undefined,
        });
        // Stream the body through unchanged (SSE for streamGenerateContent).
        const out = new Headers();
        for (const name of ['content-type', 'cache-control']) {
            const value = upstream.headers.get(name);
            if (value) out.set(name, value);
        }
        return new Response(upstream.body, { status: upstream.status, headers: out });
    },
};
