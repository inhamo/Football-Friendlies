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
  // tell an open app at once, so a challenge is on the screen the moment it is sent
  else event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((pages) => pages.forEach((page) => page.postMessage({ news: true }))));
  const calling = String(note.open || "").startsWith("Call:");
  const show = () =>
    self.registration.showNotification(note.title || "Grassroots", {
      body: note.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: note.tag,
      renotify: Boolean(note.tag),
      // a call stays on the screen, shakes for longer and has its own buttons
      vibrate: calling ? [700, 300, 700, 300, 700, 300, 700, 300, 700] : [120, 60, 120],
      requireInteraction: calling,
      ...(calling ? { actions: [{ action: "answer", title: "Answer" }, { action: "no", title: "No" }] } : {}),
      data: { open: note.open || "Home" },
    });
  // take the old notice away first, so the phone sounds again at every ring
  event.waitUntil(calling ? self.registration.getNotifications({ tag: "call" }).then((old) => old.forEach((item) => item.close()), () => {}).then(show) : show());
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  let open = event.notification.data?.open || "Home";
  if (open.startsWith("Call:")) {
    if (event.action === "no")
      return event.waitUntil(fetch("/api/call", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "no", id: open.slice(5) }) }).catch(() => {}));
    if (event.action === "answer") open = `Answer:${open.slice(5)}`;
  }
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
