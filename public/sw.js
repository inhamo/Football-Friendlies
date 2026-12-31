// Shows phone alerts when Grassroots is closed. It stores nothing and never
// touches pages or downloads.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("push", (event) => {
  let note = {};
  try {
    note = event.data.json();
  } catch {}
  // an open app rings by itself; a closed one shows the notification
  if (String(note.open || "").startsWith("Call:"))
    event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((pages) => pages.forEach((page) => page.postMessage({ open: note.open }))));
  event.waitUntil(
    self.registration.showNotification(note.title || "Grassroots", {
      body: note.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: note.tag,
      renotify: Boolean(note.tag),
      vibrate: [120, 60, 120],
      data: { open: note.open || "Home" },
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const open = event.notification.data?.open || "Home";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (pages) => {
      if (pages[0]) {
        await pages[0].focus().catch(() => {});
        pages[0].postMessage({ open });
        return;
      }
      await self.clients.openWindow(`/?open=${encodeURIComponent(open)}`);
    }),
  );
});
