import type { Chat, User } from "@/lib/stroy/types";

export function uid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function round3(n: number) {
  return Math.round(n * 1000) / 1000;
}

export function formatQty(n: number) {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 }).format(n);
}

export function formatMoney(n: number) {
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(n))} ₽`;
}

export function formatWhen(ts: number) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(ts);
}

export function localISODate(d = new Date()) {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

export function chatTitle(chat: Chat, users: User[], uidValue: string | null) {
  if (chat.type === "group") return chat.title;
  const other = chat.memberIds.find((id) => id !== uidValue);
  return users.find((u) => u.id === other)?.name ?? chat.title;
}

export function countUnread(
  messages: { chatId: string; authorId: string; createdAt: number }[],
  readAt: number,
  userId: string,
  chatId: string,
) {
  let n = 0;
  for (const m of messages) {
    if (m.chatId === chatId && m.authorId !== userId && m.createdAt > readAt) n += 1;
  }
  return n;
}
