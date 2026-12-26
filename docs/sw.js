/* Offline support: precache every page listed in precache.json, then serve
   cache-first and refresh in the background (stale-while-revalidate). */
const LIST = 'precache.json';

self.addEventListener('install', (e) => {
	e.waitUntil(
		(async () => {
			const { version, files } = await (await fetch(LIST, { cache: 'no-store' })).json();
			const cache = await caches.open('bib-' + version);
			await cache.addAll(files);
			self.skipWaiting();
		})()
	);
});

self.addEventListener('activate', (e) => {
	e.waitUntil(
		(async () => {
			const { version } = await (await fetch(LIST, { cache: 'no-store' })).json().catch(() => ({}));
			if (version) for (const k of await caches.keys()) if (k.startsWith('bib-') && k !== 'bib-' + version) await caches.delete(k);
			await self.clients.claim();
		})()
	);
});

self.addEventListener('fetch', (e) => {
	const url = new URL(e.request.url);
	if (e.request.method !== 'GET' || !url.href.startsWith(registration.scope) || url.pathname.endsWith(LIST)) return;
	e.respondWith(
		(async () => {
			let cached = await caches.match(e.request, { ignoreSearch: true });
			// some servers redirect index.html to its folder, and browsers refuse a redirected response for a page load
			if (cached?.redirected) cached = new Response(cached.body, { headers: cached.headers });
			const fresh = fetch(e.request)
				.then(async (res) => {
					if (res.ok) {
						const names = (await caches.keys()).filter((k) => k.startsWith('bib-'));
						if (names.length) (await caches.open(names[names.length - 1])).put(e.request, res.clone());
					}
					return res;
				})
				.catch(() => cached);
			return cached || fresh;
		})()
	);
});
