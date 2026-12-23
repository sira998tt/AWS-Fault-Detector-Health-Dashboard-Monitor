const CACHE_NAME = 'tmd-monitor-pwa-v5';

self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        ).then(() => clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    event.respondWith(
        fetch(event.request).catch(() => caches.match(event.request))
    );
});

// รับสัญญาณ Web Push จาก radar_monitor.py แม้ปิดแอปหรือล็อกหน้าจอ
self.addEventListener('push', (event) => {
    let data = {
        title: 'TMD Monitor',
        body: 'ตรวจพบการเปลี่ยนแปลงสถานะเรดาร์',
        url: './'
    };
    if (event.data) {
        try {
            data = Object.assign(data, event.data.json());
        } catch (e) {
            data.body = event.data.text();
        }
    }

    const isRecovery = (data.title && (data.title.includes('ปกติแล้ว') || data.title.includes('หมดเวลา')));
    const vibratePattern = isRecovery
        ? [200, 100, 200]
        : [500, 150, 500, 150, 500, 150, 800];

    const options = {
        body: data.body,
        icon: './icon-192.png',
        badge: './badge-icon.png',
        vibrate: vibratePattern,
        silent: false,
        requireInteraction: !isRecovery,
        tag: data.tag || 'tmd-radar-alert',
        renotify: true,
        data: { url: data.url || './' }
    };

    if (data.image) {
        options.image = data.image;
    }

    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

// เมื่อแตะที่การ์ดแจ้งเตือนบนหน้าจอล็อก ให้เปิดหรือสลับกลับมาที่แอปเดิม
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const targetUrl = (event.notification.data && event.notification.data.url) || './';
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
            for (const client of windowClients) {
                if (client.url.startsWith(self.location.origin) && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});
