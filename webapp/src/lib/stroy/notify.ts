import { toast } from "sonner";

type NotifyOptions = NotificationOptions & { renotify?: boolean; vibrate?: number[] };

export async function registerNotifyWorker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("/stroy-sw.js", { scope: "/" });
  } catch {
    return null;
  }
}

export async function askNotifyPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  try {
    await registerNotifyWorker();
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function systemNotify(title: string, body: string, tag?: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  const payload: NotifyOptions = {
    body,
    lang: "ru",
    tag: tag ?? `stroy-${Date.now()}`,
    renotify: true,
    silent: false,
    icon: "/notify-icon.png",
    badge: "/notify-icon.png",
    vibrate: [120, 40, 120],
    data: { url: "/" },
  };
  try {
    let reg = await navigator.serviceWorker?.getRegistration();
    if (!reg) reg = (await registerNotifyWorker()) ?? undefined;
    if (reg) {
      await reg.showNotification(title, payload);
      return;
    }
  } catch {
    /* page notification still tries below */
  }
  try {
    new Notification(title, { body, lang: "ru", icon: "/notify-icon.png" });
  } catch {
    /* in-app list already has the event */
  }
}

export function ping(title: string, body: string, system: boolean, tag?: string) {
  queueMicrotask(() => {
    if (typeof document === "undefined" || document.visibilityState === "visible") {
      toast(title, { description: body, duration: 1400 });
    }
    if (system) void systemNotify(title, body, tag);
  });
}