// FITCORE: funcionamento sem internet.
// Ao publicar uma versão nova, aumente o número abaixo para os aparelhos baixarem a atualização.
const CACHE = "fitcore-v13";
const SHELL = ["./", "./index.html", "./supabase.js", "./manifest.webmanifest", "./privacidade.html",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  // Login e sincronização sempre vão direto para a internet.
  if (req.method !== "GET" || url.hostname.endsWith("supabase.co")) return;

  // Páginas: tenta a internet primeiro (pega atualizações) e usa a cópia salva se estiver sem conexão.
  // Só a página do app vira a cópia offline; outras páginas (download, privacidade) têm a sua.
  if (req.mode === "navigate") {
    const scope = new URL(self.registration.scope).pathname;
    const isApp = url.pathname === scope || url.pathname === scope + "index.html";
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(isApp ? "./index.html" : req, copy)); }
      return r;
    }).catch(() => caches.match(isApp ? "./index.html" : req).then(hit => hit || caches.match("./index.html"))));
    return;
  }

  // Arquivos (ícones, fontes, biblioteca): usa a cópia salva e guarda o que vier novo.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    const cacheable = r.ok || r.type === "opaque";
    if (cacheable && (url.origin === location.origin || url.hostname.endsWith("googleapis.com") || url.hostname.endsWith("gstatic.com"))) {
      const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy));
    }
    return r;
  })));
});

// Lembretes (notificações push enviadas pelo servidor do FITCORE).
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  const scope = self.registration.scope;
  e.waitUntil(self.registration.showNotification(d.title || "FITCORE", {
    body: d.body || "", tag: d.tag || "fitcore", renotify: true,
    icon: scope + "icons/icon-192.png", badge: scope + "icons/icon-192.png",
    data: { url: scope + (d.page ? "#" + d.page : "") }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const c = list.find(w => w.url.startsWith(self.registration.scope) && !w.url.includes("/baixar"));
    if (c) { c.navigate ? c.navigate(url).catch(() => {}) : null; return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
