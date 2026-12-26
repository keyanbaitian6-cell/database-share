// 公開stageで内容由来の版と正確なファイルURLに置換する。Google通信は保存・中継しない。
const VERSION = 'd67cdbf1b7b1';
const FILES = ["./index.html", "./android.html", "./app.mjs?v=d67cdbf1b7b1", "./apple-touch-icon.png?v=d67cdbf1b7b1", "./capture_health.mjs?v=d67cdbf1b7b1", "./character_birthdays.json?v=d67cdbf1b7b1", "./daily_learning.mjs?v=d67cdbf1b7b1", "./data.mjs?v=d67cdbf1b7b1", "./event_candidates.mjs?v=d67cdbf1b7b1", "./event_history.mjs?v=d67cdbf1b7b1", "./favicon.png?v=d67cdbf1b7b1", "./icon-192.png?v=d67cdbf1b7b1", "./icon-512.png?v=d67cdbf1b7b1", "./manifest-android.json?v=d67cdbf1b7b1", "./manifest.json?v=d67cdbf1b7b1", "./net.mjs?v=d67cdbf1b7b1", "./offline.mjs?v=d67cdbf1b7b1", "./recommendations.mjs?v=d67cdbf1b7b1", "./sao.mjs?v=d67cdbf1b7b1", "./sao_patterns.mjs?v=d67cdbf1b7b1", "./viewer_parts.mjs?v=d67cdbf1b7b1"];
const PREFIX = 'database-share-shell-' + new URL(self.registration.scope).pathname + '-';
const CACHE = PREFIX + VERSION;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      for (const file of FILES) {
        const response = await fetch(new Request(file, {cache: 'reload'}));
        if (!response.ok) throw new Error('オフライン用ファイルを取得できませんでした。');
        if (['./index.html', './android.html'].includes(file) && VERSION !== 'development' && !(await response.clone().text()).includes('./app.mjs?v=' + VERSION)) {
          throw new Error('公開ファイルの版が一致しません。次回再試行します。');
        }
        await cache.put(file, response);
      }
    } catch (error) { await caches.delete(CACHE); throw error; }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE)
    .map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', event => { if (event.data === 'activate') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url), scope = new URL(self.registration.scope);
  if (event.request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      try { const response = await fetch(event.request); if (response.ok) return response; } catch { /* 保存済みで起動する */ }
      const page = url.pathname.endsWith('/android.html') ? './android.html' : './index.html';
      return (await caches.open(CACHE)).match(new URL(page, scope).href);
    })());
  } else {
    const file = FILES.find(file => {
      const saved = new URL(file, scope);
      return saved.pathname === url.pathname && (!url.search || saved.search === url.search);
    });
    if (file) event.respondWith(caches.open(CACHE).then(async cache =>
      (await cache.match(new URL(file, scope).href)) || fetch(event.request)));
  }
});
