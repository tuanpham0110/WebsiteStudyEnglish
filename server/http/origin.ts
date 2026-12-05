const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

export function isAllowedOrigin(origin: string, requestUrl: string, allowlist: string[]): boolean {
    let parsed: URL;
    try {
        parsed = new URL(origin);
    } catch {
        return false;
    }
    const self = new URL(requestUrl);
    if (parsed.origin === self.origin) return true;
    // Local development (Vite on :5173 proxying to wrangler on :8788): loopback pages
    // may call a loopback API. A deployed API never runs on a loopback host.
    if (LOOPBACK.has(self.hostname) && LOOPBACK.has(parsed.hostname) && parsed.protocol === 'http:') return true;
    return allowlist.some((entry) => {
        if (entry === parsed.origin) return true;
        // "https://*.example.pages.dev" matches one subdomain level (preview deployments).
        const wildcard = /^(https?):\/\/\*\.(.+)$/.exec(entry);
        if (!wildcard) return false;
        const [, scheme, suffix] = wildcard;
        return parsed.protocol === `${scheme}:` && parsed.hostname.endsWith(`.${suffix}`) && !parsed.hostname.slice(0, -suffix.length - 1).includes('.');
    });
}
