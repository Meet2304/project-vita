"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function urlBase64ToUint8Array(base64String: string): BufferSource {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output.buffer;
}

function isIosDevice(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

function isStandaloneMode(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

function getPushEnvironment() {
  const supported =
    "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

  return {
    supported,
    permission: supported ? Notification.permission : ("default" as NotificationPermission),
    iosNeedsInstall: supported && isIosDevice() && !isStandaloneMode(),
  };
}

function subscribeToPushEnvironment(onStoreChange: () => void) {
  window.addEventListener("focus", onStoreChange);
  return () => window.removeEventListener("focus", onStoreChange);
}

function getServerPushEnvironment() {
  return {
    supported: false,
    permission: "default" as NotificationPermission,
    iosNeedsInstall: false,
  };
}

export function PushManager() {
  const { supported, permission: initialPermission, iosNeedsInstall } = useSyncExternalStore(
    subscribeToPushEnvironment,
    getPushEnvironment,
    getServerPushEnvironment,
  );

  const [permission, setPermission] = useState(initialPermission);
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showIosPrompt, setShowIosPrompt] = useState(iosNeedsInstall);

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

  const syncExistingSubscription = useCallback(async () => {
    if (!supported || !publicKey) return;

    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const existing = await registration.pushManager.getSubscription();
      if (!existing) {
        setSubscribed(false);
        return;
      }

      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: existing.endpoint,
          keys: {
            p256dh: existing.getKey("p256dh")
              ? arrayBufferToBase64Url(existing.getKey("p256dh")!)
              : "",
            auth: existing.getKey("auth")
              ? arrayBufferToBase64Url(existing.getKey("auth")!)
              : "",
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to sync push subscription");
      }

      setSubscribed(true);
    } catch (err) {
      console.error(err);
      setSubscribed(false);
    }
  }, [publicKey, supported]);

  useEffect(() => {
    if (!supported) return;

    let cancelled = false;

    void (async () => {
      await syncExistingSubscription();
      if (cancelled) return;
    })();

    return () => {
      cancelled = true;
    };
  }, [supported, syncExistingSubscription]);

  const subscribe = async () => {
    setError(null);

    if (iosNeedsInstall) {
      setShowIosPrompt(true);
      return;
    }

    if (!publicKey) {
      setError("Push notifications are not configured.");
      return;
    }

    setLoading(true);

    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const nextPermission = await Notification.requestPermission();
      setPermission(nextPermission);

      if (nextPermission !== "granted") {
        setError("Notification permission was denied.");
        return;
      }

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const p256dhKey = subscription.getKey("p256dh");
      const authKey = subscription.getKey("auth");

      if (!p256dhKey || !authKey) {
        throw new Error("Invalid push subscription keys");
      }

      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
          keys: {
            p256dh: arrayBufferToBase64Url(p256dhKey),
            auth: arrayBufferToBase64Url(authKey),
          },
        }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Subscription failed");
      }

      setSubscribed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not enable notifications");
    } finally {
      setLoading(false);
    }
  };

  if (!supported) {
    return (
      <p className="text-sm text-muted">
        Push notifications are not supported in this browser.
      </p>
    );
  }

  return (
    <div className="space-y-3 rounded-card border border-border bg-surface p-4">
      <div>
        <h3 className="font-heading text-base font-semibold text-ink">Push notifications</h3>
        <p className="mt-1 text-sm text-muted">
          Get reminded when it is time to log readings, even when Vita is in the background.
        </p>
      </div>

      {showIosPrompt ? (
        <div className="rounded-xl bg-wash px-4 py-3 text-sm text-ink">
          <p className="font-medium">Install Vita on your Home Screen</p>
          <p className="mt-1 text-muted">
            On iPhone, tap Share, then &quot;Add to Home Screen&quot; before enabling push
            notifications.
          </p>
        </div>
      ) : null}

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <div className="flex items-center gap-3">
        <Button onClick={() => void subscribe()} disabled={loading || subscribed} size="sm">
          {subscribed ? "Notifications enabled" : loading ? "Enabling…" : "Enable notifications"}
        </Button>
        <span className="text-xs text-muted">
          Permission: {permission}
          {subscribed ? " · Subscribed" : ""}
        </span>
      </div>
    </div>
  );
}
