/* service-worker.js — Uygulamayı internetsiz çalıştırır.
   İlk açılışta (internet varken) aşağıdaki dosyaların hepsini iPhone'a kaydeder.
   Sonra her istekte önce bu kayıttan cevap verir; internet hiç gerekmez.

   GÜNCELLEME: Bir dosyayı değiştirdiğinde CACHE_VERSION değerini artır (v1 -> v2).
   Uygulama açıldığında "Yeni sürüm hazır" der; "Yenile"ye dokununca yeni sürüm gelir. */
const CACHE_VERSION = "v3";
const CACHE_NAME = "kelime-macerasi-" + CACHE_VERSION;

const FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./db.js",
  "./scenes.js",
  "./fonts/Baloo2.ttf",
  "./data/terms.js",
  "./data/widget.js",
  "./manifest.json",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/splash-1179x2556.png",
  "./icons/splash-1290x2796.png",
  "./icons/splash-1170x2532.png",
  "./icons/splash-1284x2778.png",
  "./icons/splash-1125x2436.png",
  "./icons/splash-828x1792.png",
  "./icons/splash-750x1334.png",
];

// Kurulum: tüm dosyaları önbelleğe al
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
  );
});

// Etkinleştirme: eski sürümlerin önbelleğini sil
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("kelime-macerasi-") && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Uygulama "Yenile" deyince bekleyen yeni sürüme geç
self.addEventListener("message", event => {
  if (event.data === "skipWaiting") self.skipWaiting();
});

// İstekler: önce önbellek, yoksa internet (ve gelen cevabı da önbelleğe ekle)
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // dış adreslere karışma

  // Sayfa açılışları: internet yoksa index.html'i ver
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match("./index.html", { ignoreSearch: true })
        .then(cached => cached || fetch(req))
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
