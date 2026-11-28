const CACHE_NAME = 'app-offline-v1';
const APP_ASSETS = ['./', './index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // 1. Dejar que WebLLM gestione la caché de los pesos del modelo (Hugging Face)
  if (url.includes('huggingface.co') || url.includes('cdn-lfs')) {
    return;
  }

  // 2. Guardar en caché la librería JS de WebLLM para uso sin internet
  if (url.includes('esm.run') || url.includes('cdn.jsdelivr.net')) {
    event.respondWith(
      caches.open('webllm-lib-v1').then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const response = await fetch(event.request);
        cache.put(event.request, response.clone());
        return response;
      })
    );
    return;
  }

  // 3. Red primero para tu app (actualiza cambios de GitHub Pages) y caché si estás offline
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
