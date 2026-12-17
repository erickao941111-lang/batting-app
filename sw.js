/* 打擊分析離線版：把整個 App 存進手機。每次發布新版要改 VERSION，手機才會發現有更新。 */
const VERSION = 'v19';
const CACHE = 'bat-app-' + VERSION;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png',
  'pose.js', 'assets.js', 'pose_solution_packed_assets_loader.js',
  'pose_solution_simd_wasm_bin.js', 'pose_solution_simd_wasm_bin.wasm',
  'pose_solution_wasm_bin.js', 'pose_solution_wasm_bin.wasm'
];

self.addEventListener('install', e => {
  // cache: 'reload' 避開瀏覽器自己的 HTTP 快取，確保存進去的是這一版
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('bat-app-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 使用者按「有新版本・點我更新」才換版，不會分析到一半突然重新整理
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // App 自己的檔案：先用手機裡存的；開頁面時沒網路也回 index.html
    e.respondWith(caches.open(CACHE).then(c =>
      c.match(req, { ignoreSearch: true }).then(hit => hit ||
        (req.mode === 'navigate' ? c.match('index.html') : null) ||
        fetch(req))));
    return;
  }
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    // 字型：有抓過就存起來，沒網路時用存的；沒有就用系統字型
    e.respondWith(caches.open('bat-fonts').then(c => c.match(req).then(hit => hit ||
      fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }))));
  }
});
