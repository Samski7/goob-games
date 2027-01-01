// Eerst het net, anders de bewaarde kopie: zo werkt de app ook zonder internet.
const CACHE = 'goobgame-1';

// Alles wat de app nodig heeft om zonder internet te starten. npm test controleert of deze lijst klopt.
const FILES = [
  './',
  'manifest.webmanifest',
  'icon.png',
  'src/styles.css',
  'src/config.js',
  'src/data/access.js',
  'src/data/catalog.js',
  'src/data/cloud.js',
  'src/data/normalize.js',
  'src/data/patch.js',
  'src/data/players.js',
  'src/data/stats.js',
  'src/data/store.js',
  'src/data/temporary.js',
  'src/games/bid.js',
  'src/games/index.js',
  'src/games/kingen.js',
  'src/games/points.js',
  'src/games/simple.js',
  'src/games/wiezen.js',
  'src/lib/dom.js',
  'src/lib/format.js',
  'src/lib/objects.js',
  'src/lib/storage.js',
  'src/main.js',
  'src/ui/actions.js',
  'src/ui/art.js',
  'src/ui/backup.js',
  'src/ui/chart.js',
  'src/ui/components.js',
  'src/ui/current-round.js',
  'src/ui/dialog.js',
  'src/ui/events.js',
  'src/ui/fields.js',
  'src/ui/forms.js',
  'src/ui/games/bid.js',
  'src/ui/games/index.js',
  'src/ui/games/kingen.js',
  'src/ui/games/simple.js',
  'src/ui/games/wiezen.js',
  'src/ui/live.js',
  'src/ui/navigation.js',
  'src/ui/render.js',
  'src/ui/scoresheet.js',
  'src/ui/screens/edit.js',
  'src/ui/screens/games.js',
  'src/ui/screens/gate.js',
  'src/ui/screens/history.js',
  'src/ui/screens/home.js',
  'src/ui/screens/index.js',
  'src/ui/screens/leaderboard.js',
  'src/ui/screens/players.js',
  'src/ui/screens/session.js',
  'src/ui/screens/start.js',
  'src/ui/space.js',
  'src/ui/state.js',
  'src/ui/wake-lock.js',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  const requests = FILES.map(file => new Request(file, { cache: 'no-cache' }));
  e.waitUntil(caches.open(CACHE).then(cache => cache.addAll(requests)));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), own = url.origin === location.origin;
  if (e.request.method !== 'GET' || !(own || /^fonts\./.test(url.hostname))) return;
  e.respondWith(fromNetwork(e, own).catch(() => fromCache(e.request)));
});

async function fromNetwork(e, own) {
  // Eigen bestanden altijd navragen: anders mengt de browser na een nieuwe versie oude en nieuwe modules.
  const response = await fetch(e.request, own ? { cache: 'no-cache' } : {});
  if (response.ok || response.type === 'opaque') {
    const copy = response.clone();
    e.waitUntil(caches.open(CACHE).then(cache => cache.put(e.request, copy)));
  }
  return response;
}

const fromCache = async request => (await caches.match(request, { ignoreSearch: true })) || Response.error();
