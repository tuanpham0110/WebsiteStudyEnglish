// Cache only this public offline shell. Authenticated responses are never cached.
const CACHE = 'englishai-offline-shell-v3';
const SHELL = ['/offline.html','/offline.js','/offline.css','/favicon.svg','/manifest.webmanifest'];
// Cloudflare Pages serves /offline.html at /offline (308 redirect). Browsers refuse a
// redirected response for a navigation, so store a fresh, non-redirected copy.
async function cleanCopy(path) {
    const response = await fetch(path,{ cache: 'reload' });
    if (!response.ok) throw new Error(`offline shell ${path}: ${response.status}`);
    if (!response.redirected) return response;
    return new Response(await response.blob(),{ status: response.status,statusText: response.statusText,headers: response.headers });
}
self.addEventListener('install',(event) => {
    event.waitUntil(caches.open(CACHE)
        .then((cache) => Promise.all(SHELL.map(async (path) => cache.put(path,await cleanCopy(path)))))
        .then(() => self.skipWaiting()));
});
self.addEventListener('activate',(event) => {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('englishai-offline-shell-') && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch',(event) => {
    const url = new URL(event.request.url);
    if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
    if (SHELL.includes(url.pathname)) {
        event.respondWith(caches.open(CACHE).then(async (cache) => await cache.match(url.pathname) || fetch(event.request)));
    } else if (event.request.mode === 'navigate') {
        event.respondWith(fetch(event.request).catch(async () => {
            const cached = await caches.open(CACHE).then((cache) => cache.match('/offline.html'));
            return cached || new Response('Chưa tải thư viện offline. Hãy kết nối mạng để thử lại.',{ status: 503 });
        }));
    }
});

// Study reminders (Web Push). The payload is JSON {title, body, url, tag} encrypted
// by the server; only same-origin paths are opened.
self.addEventListener('push',(event) => {
    let data;
    try { data = event.data ? event.data.json() : {}; } catch { data = {}; }
    if (!data || typeof data !== 'object') data = {};
    const title = typeof data.title === 'string' ? data.title.slice(0,80) : 'EnglishAI';
    const url = typeof data.url === 'string' && data.url.startsWith('/') && !data.url.startsWith('//') ? data.url : '/app';
    event.waitUntil(self.registration.showNotification(title,{
        body: typeof data.body === 'string' ? data.body.slice(0,200) : 'Đến giờ học tiếng Anh rồi.',
        icon: '/favicon.svg',
        badge: '/favicon.svg',
        tag: typeof data.tag === 'string' ? data.tag : 'englishai',
        data: { url },
    }));
});
self.addEventListener('notificationclick',(event) => {
    event.notification.close();
    const url = new URL((event.notification.data && event.notification.data.url) || '/app', self.location.origin).href;
    event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
        const existing = windows.find((w) => w.url.startsWith(self.location.origin));
        if (existing) return existing.focus().then((w) => w.navigate ? w.navigate(url) : w);
        return self.clients.openWindow(url);
    }));
});
