self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() || {} : {}; } catch (_) {}
  const customer = typeof data.title === 'string' && data.title ? data.title.replace(/\s+/g, ' ').trim().slice(0,100) : 'ลูกค้าจากเว็บไซต์';
  const body = typeof data.body === 'string' && data.body ? data.body.slice(0,160) : 'มีข้อความใหม่จากเว็บไซต์';
  const photo = typeof data.avatar === 'string' && /^https:\/\/(?:profile\.line-scdn\.net|obs\.line-scdn\.net|profile\.line\.naver\.jp)(?:[/?#][^\s]*)?$/.test(data.avatar) ? data.avatar : '';
  event.waitUntil(self.registration.showNotification('SAIJAI T-Shirt', {
    body: `${customer}\n${body}`, icon: photo || '/saijai-192.png'
  }));
});
self.addEventListener('notificationclick', event => { event.notification.close(); event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => { const inbox = windows.find(w => new URL(w.url).pathname === '/admin-inbox.html'); return inbox ? inbox.focus() : clients.openWindow('/admin-inbox.html'); })); });