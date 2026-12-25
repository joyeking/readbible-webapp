self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('push', event => {
  event.waitUntil((async () => {
    const verse = event.data?.json();
    if (!verse || typeof verse.title !== 'string' || typeof verse.body !== 'string') return;
    await self.registration.showNotification(verse.title, {
      body: verse.body,
      icon: '/favicon.png',
      tag: `readbible-daily-verse-${verse.date}`,
    });
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const destination = new URL('/', self.location.origin);
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const home = windows.find(client => client.url === destination.href);
    return home ? home.focus() : self.clients.openWindow(destination.href);
  })());
});
