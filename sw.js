// Service worker : garde une copie de l'appli sur le téléphone pour qu'elle
// fonctionne sans réseau. Les données, elles, sont dans IndexedDB.
//
// IMPORTANT : changer VERSION à chaque mise en ligne d'une modification,
// sinon l'iPhone continuera d'utiliser l'ancienne copie.
//
// Les caches s'appellent « pizzeria-… » : Brasserie Ensen, publiée sur le même
// domaine github.io, supprime tous les caches « ensen-… » qui ne sont pas les siens.

const VERSION = '0.6.0';
const PREFIXE = 'pizzeria-';
const CACHE = `${PREFIXE}${VERSION}`;
// Sur l'ordinateur (serveur local), les fichiers frais passent avant la copie : chaque modification
// se voit en rechargeant la page. En ligne, la copie gardée passe d'abord (rapide, hors ligne).
const EN_LOCAL = ['localhost', '127.0.0.1'].includes(self.location.hostname);

const FICHIERS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './css/etiquette.css',
  './css/palettes.css',
  './css/systeme.css',
  './js/app.js',
  './js/calculs.js',
  './js/carnet.js',
  './js/composants.js',
  './js/db.js',
  './js/donnees.js',
  './js/ecrans.js',
  './js/exemples.js',
  './js/fournee.js',
  './js/import.js',
  './js/outils.js',
  './js/palettes.js',
  './js/planning.js',
  './js/recettes.js',
  './js/ui.js',
  './fonts/Courgette-Regular.ttf',
  './fonts/JosefinSans-Bold.ttf',
  './fonts/JosefinSans-Light.ttf',
  './fonts/JosefinSans-LightItalic.ttf',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (evenement) => {
  evenement.waitUntil(
    // cache: 'reload' contourne le cache HTTP de GitHub Pages (10 min) pour prendre les fichiers neufs.
    caches.open(CACHE).then((cache) => cache.addAll(FICHIERS.map((url) => new Request(url, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (evenement) => {
  evenement.waitUntil(
    caches
      .keys()
      .then((noms) => Promise.all(noms.filter((nom) => nom.startsWith(PREFIXE) && nom !== CACHE).map((nom) => caches.delete(nom))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (evenement) => {
  // L'appli demande l'activation quand on touche « Mettre à jour ».
  if (evenement.data === 'activer') self.skipWaiting();
  // Version affichée dans Réglages.
  if (evenement.data === 'version') evenement.source?.postMessage({ type: 'version', version: VERSION });
});

self.addEventListener('fetch', (evenement) => {
  const requete = evenement.request;
  if (requete.method !== 'GET' || new URL(requete.url).origin !== self.location.origin) return;
  // « Ajouter au Calendrier » (js/app.js) : le fichier .ics préparé par l'appli, servi à une vraie
  // adresse pour que l'iPhone ouvre le Calendrier. Absent : retour à l'appli.
  if (new URL(requete.url).pathname.endsWith('/calendrier.ics')) {
    evenement.respondWith(
      caches
        .open(`${PREFIXE}calendrier`)
        .then((cache) => cache.match(requete, { ignoreSearch: true }))
        .then(
          (fichier) =>
            fichier ??
            new Response('<!doctype html><meta charset="utf-8"><title>Pizzeria Ensen</title><script>history.back()</script>', {
              status: 404,
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            }),
        ),
    );
    return;
  }
  if (EN_LOCAL) {
    evenement.respondWith(
      fetch(requete).catch(() =>
        caches.match(requete, { ignoreSearch: true }).then((enCache) => enCache ?? caches.match('./index.html')),
      ),
    );
    return;
  }
  evenement.respondWith(
    caches.match(requete, { ignoreSearch: true }).then(
      (enCache) =>
        enCache ??
        fetch(requete).catch(() => (requete.mode === 'navigate' ? caches.match('./index.html') : Response.error())),
    ),
  );
});
