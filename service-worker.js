// 缓存版本标识
const CACHE_VERSION = 'v1';
const CACHE_NAME = `tetris-cache-${CACHE_VERSION}`;

// 需要缓存的资源列表
const STATIC_ASSETS = [
  '.',
  'index.html',
  'style.css',
  'main.js',
  'game.js',
  'tetromino.js',
  'audio.js',
  'modes.js',
  'themes.js',
  'powerups.js',
  'leaderboard.js',
  'manifest.json'
];

// 安装事件 - 预缓存静态资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('缓存已打开');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => self.skipWaiting()) // 立即激活新版本
  );
});

// 激活事件 - 清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.filter((cacheName) => {
            return cacheName.startsWith('tetris-cache-') &&
                   cacheName !== CACHE_NAME;
          })
          .map((cacheName) => {
            return caches.delete(cacheName);
          })
        );
      })
      .then(() => self.clients.claim()) // 控制未控制的客户端
  );
});

// 资源请求事件 - 缓存优先策略
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        // 如果找到缓存，直接返回
        if (cachedResponse) {
          return cachedResponse;
        }
        
        // 否则尝试网络请求
        return fetch(event.request)
          .then((networkResponse) => {
            // 如果响应有效，将其克隆并存储到缓存中
            if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME)
                .then((cache) => {
                  cache.put(event.request, responseToCache);
                });
            }
            return networkResponse;
          })
          .catch(() => {
            // 如果是HTML请求且网络不可用，返回缓存的index.html
            if (event.request.headers.get('accept').includes('text/html')) {
              return caches.match('index.html');
            }
          });
      })
  );
});

// 后台同步事件 - 可用于同步游戏分数等
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-scores') {
    event.waitUntil(syncScores());
  }
});

// 模拟同步分数的函数
async function syncScores() {
  // 这里可以实现与服务器同步分数的逻辑
  console.log('尝试同步分数');
  return Promise.resolve();
}