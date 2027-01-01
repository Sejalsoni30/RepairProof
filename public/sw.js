const CACHE_NAME = 'repairproof-shell-v1'
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons.svg',
  '/pwa-192.png',
  '/pwa-512.png',
]

/**
 * @typedef {{
 *   waitUntil: (promise: Promise<unknown>) => void
 *   respondWith?: (response: Promise<Response> | Response) => void
 *   request?: Request
 *   data?: { type?: string }
 * }} SwEvent
 *
 * @typedef {{
 *   addEventListener: (type: string, listener: (event: SwEvent) => void) => void
 *   skipWaiting: () => Promise<void>
 *   clients: { claim: () => Promise<void> }
 *   location: Location
 * }} SwScope
 */

/** @type {SwScope} */
const sw = /** @type {SwScope} */ (/** @type {unknown} */ (self))

sw.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => undefined))
      .then(() => sw.skipWaiting()),
  )
})

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('repairproof-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => sw.clients.claim()),
  )
})

sw.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    void sw.skipWaiting()
  }
})

sw.addEventListener('fetch', (event) => {
  const request = event.request
  if (!request || request.method !== 'GET' || !event.respondWith) return

  let url
  try {
    url = new URL(request.url)
  } catch {
    return
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return
  if (url.origin !== sw.location.origin) return

  // Never intercept Vite dev/HMR endpoints if SW happens to run locally
  if (
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then((cache) => cache.put('/', copy))
          }
          return response
        })
        .catch(async () => {
          const cachedRoot = (await caches.match('/')) || (await caches.match('/index.html'))
          return cachedRoot || Response.error()
        }),
    )
    return
  }

  event.respondWith(
    caches.match(request).then(async (cached) => {
      try {
        const response = await fetch(request)
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone()
          void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
        }
        return response
      } catch {
        return cached || Response.error()
      }
    }),
  )
})
