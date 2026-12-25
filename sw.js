// Отдаёт игру, сохранённую в телефоне. Файлы лежат под своими отпечатками, а запись «current» перечисляет файлы рабочей версии.
// Загруженная новая версия ждёт в записи «next» и включается целиком при следующем запуске, поэтому файлы разных версий не смешиваются.
const BOX = 'volna-1', HOME = self.registration.scope, ROOT = new URL(HOME).pathname, file = h => HOME + '_f/' + h, note = n => HOME + '_m/' + n;
const read = async (c, n) => { const r = await c.match(note(n)); return r ? r.json() : null; };
let files = null;
async function turn(c, e) {
  files = null; const n = await read(c, 'next'); if (!n) return;
  await c.put(note('current'), new Response(JSON.stringify(n))); await c.delete(note('next')); files = n.files;
  const keep = new Set(Object.values(n.files).map(f => file(f[0])));
  e.waitUntil((async () => { for (const k of await c.keys()) if (k.url.startsWith(HOME + '_f/') && !keep.has(k.url)) await c.delete(k); })());
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || !q.url.startsWith(HOME) || u.searchParams.has('fresh')) return;
  let p = decodeURIComponent(u.pathname.slice(ROOT.length)) || 'index.html'; const start = q.mode === 'navigate' && p === 'index.html';
  e.respondWith((async () => {
    try {
      const c = await caches.open(BOX); if (start) await turn(c, e); if (!files) { const v = await read(c, 'current'); files = v && v.files; }
      const f = files && files[p], h = f && await c.match(file(f[0])); if (h) return h;
    } catch (x) { /* хранилище недоступно: обычная загрузка */ }
    return fetch(q);
  })());
});
