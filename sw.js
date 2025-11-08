// ==========================================
// SERVICE WORKER - Le majordome de la PWA
// ==========================================

const CACHE_NAME = 'todolist-meteo-v1';

// Fichiers à mettre en cache
const FILES_TO_CACHE = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png'
];

// ==========================================
// INSTALLATION - Première mise en cache
// ==========================================

self.addEventListener('install', (event) => {
  console.log('[SW] Installation...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Mise en cache des fichiers');
        return cache.addAll(FILES_TO_CACHE);
      })
      .then(() => {
        console.log('[SW] ✅ Installation réussie');
        return self.skipWaiting();
      })
  );
});

// ==========================================
// ACTIVATION - Nettoyage des vieux caches
// ==========================================

self.addEventListener('activate', (event) => {
  console.log('[SW] Activation...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[SW] Suppression ancien cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
    .then(() => {
      console.log('[SW] ✅ Activation réussie');
      return self.clients.claim();
    })
  );
});

// ==========================================
// FETCH - Stratégie Cache First
// ==========================================

self.addEventListener('fetch', (event) => {
  // Ignorer les requêtes non-GET
  if (event.request.method !== 'GET') return;
  
  // Ignorer les requêtes vers l'API météo (toujours fetch)
  if (event.request.url.includes('open-meteo.com')) {
    event.respondWith(fetch(event.request));
    return;
  }
  
  // Stratégie: Cache First, fallback Network
  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        // Si trouvé en cache, renvoyer
        if (cachedResponse) {
          console.log('[SW] Depuis cache:', event.request.url);
          return cachedResponse;
        }
        
        // Sinon, fetch et mettre en cache
        return fetch(event.request)
          .then((response) => {
            // Vérifier que la réponse est valide
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            
            // Cloner la réponse
            const responseToCache = response.clone();
            
            // Mettre en cache
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });
            
            console.log('[SW] Depuis network:', event.request.url);
            return response;
          })
          .catch(() => {
            // En cas d'erreur réseau, afficher page offline si disponible
            console.log('[SW] Erreur réseau pour:', event.request.url);
            
            // Si c'est une navigation, retourner index.html en cache
            if (event.request.destination === 'document') {
              return caches.match('/index.html');
            }
          });
      })
  );
});

// ==========================================
// NOTIFICATIONS PUSH (optionnel pour plus tard)
// ==========================================

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  
  const title = data.title || '📝 ToDoList Météo';
  const options = {
    body: data.body || 'Nouvelle notification',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'todolist-notification'
  };
  
  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  event.waitUntil(
    clients.openWindow('/')
  );
});