const VERSION = 'vradar-v12';
const STATIC = false;
const SHELL_CACHE = `${VERSION}-shell`;
const DATA_CACHE = `${VERSION}-data`;
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './ui.js',
  './manifest.webmanifest',
  './privacy.html',
  './terms.html',
  './favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png',
];

const APP_ROOT = new URL('./', self.location.href).href;
const APP_ROOT_PATH = new URL(APP_ROOT).pathname;
const APP_ROOT_NO_SLASH = APP_ROOT_PATH.replace(/\/$/, '') || '/';
const APP_SHELL_URL = new URL('./index.html', self.location.href).href;
const APP_SHELL_PATH = new URL(APP_SHELL_URL).pathname;
const DATA_URL = new URL(STATIC ? './data/snapshot.json' : './api/snapshot', self.location.href).href;
const API_PREFIX = new URL('./api/', self.location.href).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

async function networkFirstData(request) {
  const cache = await caches.open(DATA_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(DATA_URL, response.clone()).catch(() => {});
      return response;
    }
    const cached = await cache.match(DATA_URL);
    return cached || response;
  } catch (error) {
    const cached = await cache.match(DATA_URL);
    if (cached) return cached;
    throw error;
  }
}

async function networkFirstStatic(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw new Error('离线且无缓存');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.href === DATA_URL) {
    event.respondWith(networkFirstData(request));
    return;
  }

  if (url.pathname.startsWith(API_PREFIX)) {
    return;
  }

  if (request.mode === 'navigate') {
    const isAppShell =
      url.pathname === APP_ROOT_PATH ||
      url.pathname === APP_ROOT_NO_SLASH ||
      url.pathname === APP_SHELL_PATH;
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(SHELL_CACHE);
            if (isAppShell) cache.put(APP_SHELL_URL, response.clone()).catch(() => {});
            else cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          if (isAppShell) {
            return (
              (await caches.match(APP_SHELL_URL)) ||
              (await caches.match(APP_ROOT)) ||
              Response.error()
            );
          }
          return (await caches.match(request)) || Response.error();
        }),
    );
    return;
  }

  event.respondWith(networkFirstStatic(request));
});
