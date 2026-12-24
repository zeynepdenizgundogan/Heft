// Keeps the whole app on the device, so it opens without internet.
// tools/make-installable.mjs fills in the two values and copies this file to dist/.
const CACHE = '%CACHE%';
const FILES = ['%FILES%'];
const [INDEX] = FILES;

self.addEventListener('install', (event) => {
  const files = FILES.map((file) => new Request(file, { cache: 'reload' }));
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(files))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  // The last version stays: a Heft that was open before may still need one of its files.
  const removeOld = caches
    .keys()
    .then((names) => names.filter((name) => name.startsWith('heft-') && name !== CACHE).slice(0, -1))
    .then((old) => Promise.all(old.map((name) => caches.delete(name))));
  event.waitUntil(removeOld.then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Only the app's own files. Talking to the podcast helper is not our business.
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const wanted = request.mode === 'navigate' ? INDEX : request;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(wanted))
      .then((kept) => kept ?? caches.match(request))
      .then((kept) => kept ?? fetch(request)),
  );
});
