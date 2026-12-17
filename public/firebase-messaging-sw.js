/* eslint-disable no-undef */
// Firebase Cloud Messaging background service worker scaffold.
// Populated when VITE_FIREBASE_* environment variables are configured.

self.addEventListener('push', (event) => {
  if (!event.data) return;
  try {
    const payload = event.data.json();
    const title = payload?.notification?.title || 'QueueLess Campus';
    const body = payload?.notification?.body || 'Your queue status has been updated.';
    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        data: payload?.data || {},
      })
    );
  } catch {
    // Ignore malformed push payloads
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/'));
});
