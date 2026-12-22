const CACHE = 'checkin-v3'
const PRECACHE = []

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => undefined)))
      await self.skipWaiting()
    }),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.endsWith('/sw.js')) return
  event.respondWith(respond(event, request))
})

async function respond(event, request) {
  const cache = await caches.open(CACHE)
  const cached = await readCache(cache, request)
  if (cached) {
    if (request.mode === 'navigate') keep(event, refresh(cache, request))
    return cached
  }

  try {
    const response = await fetch(request)
    if (response.ok && response.type === 'basic') keep(event, store(cache, request, response.clone()))
    return response
  } catch {
    return new Response('网络不可用', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }
}

async function readCache(cache, request) {
  const cached = await cache.match(request, { ignoreSearch: true })
  if (cached) return cached
  if (request.mode !== 'navigate') return undefined
  return cache.match(new URL('./index.html', self.location).href, { ignoreSearch: true })
}

async function refresh(cache, request) {
  const response = await fetch(request)
  if (response.ok && response.type === 'basic') await store(cache, request, response)
}

async function store(cache, request, response) {
  await cache.put(request, response.clone())
  if (request.mode === 'navigate') {
    await cache.put(new URL('./index.html', self.location).href, response.clone())
  }
}

function keep(event, task) {
  const done = task.catch(() => undefined)
  try {
    event.waitUntil(done)
  } catch {
    // 响应已经结束时，缓存更新失败也不影响这次打开
  }
}
