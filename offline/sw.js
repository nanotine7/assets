/* 離線快取。日後只要更新任何檔案，請把 VERSION 改掉（例如 v2），手機才會抓新版。 */
const VERSION = 'v4';
const PREFIX  = 'asset-audit|' + self.registration.scope + '|';
const CACHE   = PREFIX + VERSION;
const FILES   = ['./', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
));

// 只清除本程式自己的舊版快取，不影響同網站的其他網頁
self.addEventListener('activate', e => e.waitUntil(
    caches.keys()
        .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
        .then(() => self.clients.claim())
));

// 使用者按下「有新版本，點此更新」時，立即換成新版
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e =>
{
    if (e.request.method !== 'GET') return;
    const url = new URL(e.request.url);
    url.search = ''; url.hash = '';
    if (url.href === self.registration.scope + 'index.html') url.href = self.registration.scope;
    const known = FILES.some(f => new URL(f, self.registration.scope).href === url.href);
    if (!known) return;   // 其他請求照常走網路
    e.respondWith(
        caches.open(CACHE).then(c => c.match(url.href)).then(hit => hit || fetch(e.request))
    );
});
