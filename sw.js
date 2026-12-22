const CACHE_NAME="zulfikar-media-v270";const APP_SHELL = [
  "./",
  "./index.html",
  "./admin.html",
  "./admin.js",
  "./404.html",
  "./offline.html",
  "./ar/",
  "./ar/index.html",
  "./teachers.html",
  "./search.html",
  "./search.js",
  "./videos.html",
  "./audio.html",
  "./duas.html",
  "./quran.html",
  "./lessons-data.js",
  "./learning-path.html",
  "./help.html",
  "./install.html",
  "./tasbih.html",
  "./ibadah.html",
  "./knowledge.html",
  "./library.html",
  "./amharic-books.html",
  "./amharic-books-data.js",
  "./islamhouse-media.html",
  "./mosques.html",
  "./library-enhancements.js",
  "./book-reader.html",
  "./reader.html",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
  "./hadith.html",
  "./hadith-center.html",
  "./hadith-service.js",
  "./hadith.css",
  "./privacy.html",
  "./terms.html",
  "./site.css",
  "./design-system.css",
  "./experience-design.css",
  "./scholar-design.css",
  "./visual-refresh.css",
  "./interior-polish.css",
  "./app-enhancements.css",
  "./app-enhancements.js",
  "./private-lock.js",
  "./manifest.webmanifest",
  "./zulfikar-logo-128.jpg",
  "./app-icon.svg",
  "./zulfikar-logo-original-512.svg",
  "./zulfikar-icon-192.png",
  "./zulfikar-icon-512.png",
  "./zulfikar-icon-192-upload(2).png",
  "./zulfikar-icon-512-upload(2).png",
  "./islamic-architecture.svg"
,
  "./women-niqab.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        // Cache each app-shell file independently so one missing/temporary URL
        // cannot prevent the entire service worker from installing.
        const results = await Promise.allSettled(
          APP_SHELL.map(path => cache.add(path))
        );
        const failed = results.filter(result => result.status === "rejected").length;
        if (failed) console.warn("[ZULFIKAR MEDIA] App-shell cache misses:", failed);
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("zulfikar-media-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === "navigate") {
      return await cache.match("./offline.html") || await cache.match("./") ||
        new Response("ከመስመር ውጭ ነዎት። እባክዎ የተቀመጠ ገጽ ይክፈቱ።", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
    }
    return Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    return Response.error();
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isAppAsset = url.origin === self.location.origin;
  const isPdfEngine = url.origin === "https://cdnjs.cloudflare.com" &&
    url.pathname.startsWith("/ajax/libs/pdf.js/3.11.174/") &&
    (url.pathname.endsWith("/pdf.min.js") || url.pathname.endsWith("/pdf.worker.min.js"));
  if (!isAppAsset && !isPdfEngine) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (isPdfEngine || ["style", "script", "image", "font"].includes(request.destination)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(networkFirst(request));
});
