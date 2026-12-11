/* 3M 下班車 — 只快取靜態檔；API 一定走網絡 */
const CACHE = "bus3m-v3";
const ASSETS = ["./", "./index.html", "./data.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.hostname.includes("data.gov.hk")) return;           // 實時資料唔快取
  if (e.request.method !== "GET") return;
  const path = url.pathname;
  const isNetworkFirst = e.request.mode === "navigate"
    || path.endsWith("/")
    || path.endsWith("/index.html")
    || path.endsWith("/data.js");
  if (isNetworkFirst) {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => caches.match(e.request).then(r => r || (path.endsWith("/data.js") ? caches.match("./data.js") : caches.match("./index.html"))))
    );
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).catch(() => caches.match("./index.html"))));
});
