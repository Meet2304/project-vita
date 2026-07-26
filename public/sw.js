self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

function parsePushPayload(event) {
  if (!event.data) {
    return { title: "Vita", body: "You have a new notification." };
  }

  try {
    const json = event.data.json();

    if (json && typeof json === "object") {
      if ("notification" in json && json.notification && typeof json.notification === "object") {
        const n = json.notification;
        return {
          title: n.title || "Vita",
          body: n.body || "",
          url: (json.data && json.data.url) || n.url || "/",
          tag: n.tag,
        };
      }

      return {
        title: json.title || "Vita",
        body: json.body || "",
        url: json.url || (json.data && json.data.url) || "/",
        tag: json.tag,
      };
    }
  } catch {
    const text = event.data.text();
    return { title: "Vita", body: text || "You have a new notification." };
  }

  return { title: "Vita", body: "You have a new notification." };
}

self.addEventListener("push", (event) => {
  const payload = parsePushPayload(event);

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-72.png",
      tag: payload.tag,
      data: { url: payload.url || "/" },
      vibrate: [120, 60, 120],
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }

      return undefined;
    }),
  );
});
