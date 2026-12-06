import { startTransition, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bell,
  ClipboardList,
  HardHat,
  LogOut,
  MessageCircle,
  Package,
  Settings,
  Warehouse,
  Wrench,
} from "lucide-react";
import { Toaster } from "sonner";
import { ChatView } from "@/components/stroy/chat";
import { RequestView } from "@/components/stroy/request";
import { SettingsView } from "@/components/stroy/settings";
import { SupplyView } from "@/components/stroy/supply";
import { ToolsView } from "@/components/stroy/tools";
import { Button, Card, cn } from "@/components/stroy/ui";
import { WarehouseView } from "@/components/stroy/warehouse";
import { formatWhen } from "@/lib/stroy/format";
import { registerNotifyWorker } from "@/lib/stroy/notify";
import { useHydrated, useMe, useStore } from "@/lib/stroy/store";
import { APP_VERSION } from "@/lib/stroy/types";

export const Route = createFileRoute("/")({
  component: Home,
});

type Tab = "warehouse" | "tools" | "supply" | "request" | "chat" | "settings";

const TABS: { id: Tab; label: string; icon: typeof Warehouse }[] = [
  { id: "warehouse", label: "Склад", icon: Warehouse },
  { id: "tools", label: "Инструмент", icon: Wrench },
  { id: "supply", label: "Снабжение", icon: Package },
  { id: "request", label: "Заявка", icon: ClipboardList },
  { id: "chat", label: "Чат", icon: MessageCircle },
  { id: "settings", label: "Настройки", icon: Settings },
];

function Home() {
  const ready = useHydrated();
  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <p className="text-lg font-bold">СтройУчёт</p>
      </div>
    );
  }
  return <Shell />;
}

function Shell() {
  const me = useMe();
  const users = useStore((s) => s.users);
  const signIn = useStore((s) => s.signIn);
  const signOut = useStore((s) => s.signOut);
  const materialCount = useStore((s) => s.materials.length);
  const unreadChats = useStore((s) => countChatUnread(s.currentUserId, s.chats, s.messages, s.readAt));
  const unreadNotes = useStore((s) => s.notifications.reduce((n, item) => n + (item.read ? 0 : 1), 0));
  const notifications = useStore((s) => s.notifications);
  const markNotesRead = useStore((s) => s.markNotesRead);
  const [tab, setTab] = useState<Tab>("warehouse");
  const [notesOpen, setNotesOpen] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    void registerNotifyWorker();
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  function openTab(next: Tab) {
    startTransition(() => setTab(next));
  }

  function openNotes() {
    setNotesOpen(true);
    markNotesRead();
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col lg:flex-row">
      <Toaster theme="dark" position="top-center" />
      <aside className="border-b border-line bg-surface/80 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex items-center gap-3 px-4 py-4">
          <span className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-fg">
            <HardHat className="size-5" />
          </span>
          <div>
            <p className="text-lg font-bold leading-tight">СтройУчёт</p>
            <p className="text-sm text-muted">v{APP_VERSION}</p>
          </div>
        </div>
        <nav className="flex gap-2 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-3">
          {TABS.map((item) => {
            const Icon = item.icon;
            const on = tab === item.id;
            const badge = item.id === "chat" ? unreadChats : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openTab(item.id)}
                className={cn(
                  "inline-flex h-12 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold lg:w-full",
                  on ? "bg-primary text-primary-fg" : "text-fg hover:bg-surface-2",
                )}
              >
                <Icon className="size-4" />
                {item.label}
                {badge > 0 && (
                  <span className="ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-danger px-1 text-xs font-bold text-on-danger">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="mt-auto hidden gap-2 p-3 lg:grid">
          <UserCard />
          <button
            type="button"
            onClick={openNotes}
            className="flex h-12 items-center gap-2 rounded-xl px-3 text-left font-semibold hover:bg-surface-2"
          >
            <Bell className="size-4" />
            Уведомления
            {unreadNotes > 0 && (
              <span className="ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-danger px-1 text-xs font-bold text-on-danger">
                {unreadNotes}
              </span>
            )}
          </button>
          {me && (
            <button
              type="button"
              onClick={signOut}
              className="flex h-12 items-center gap-2 rounded-xl px-3 text-left font-semibold hover:bg-surface-2"
            >
              <LogOut className="size-4" />
              Выйти
            </button>
          )}
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-3 py-4 pb-8 sm:px-5">
        <div className="mb-4 flex items-center gap-2">
          <p
            className={cn(
              "min-w-0 flex-1 rounded-full border px-4 py-2 text-sm font-semibold",
              online ? "border-good/40 bg-good/15 text-good" : "border-line bg-surface-2 text-muted",
            )}
          >
            {online ? "Связь есть" : "Нет сети, данные на устройстве"}. Материалов: {materialCount}
          </p>
          <button
            type="button"
            aria-label="Уведомления"
            onClick={openNotes}
            className="relative grid size-12 shrink-0 place-items-center rounded-full border border-line bg-surface lg:hidden"
          >
            <Bell className="size-5" />
            {unreadNotes > 0 && (
              <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-xs font-bold text-on-danger">
                {unreadNotes}
              </span>
            )}
          </button>
        </div>

        {!me ? (
          <Card>
            <h1 className="text-xl font-bold">Кто сейчас работает</h1>
            <p className="mt-1 mb-4 text-sm text-muted">Выберите сотрудника. Данные останутся на этом устройстве.</p>
            <div className="grid gap-2">
              {users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => signIn(u.id)}
                  className="flex h-14 items-center justify-between rounded-xl border border-line bg-surface-2 px-3 text-left"
                >
                  <span className="font-semibold">{u.name}</span>
                  <span className="text-sm text-muted">{u.role}</span>
                </button>
              ))}
            </div>
          </Card>
        ) : (
          <>
            {tab === "warehouse" && <WarehouseView />}
            {tab === "tools" && <ToolsView />}
            {tab === "supply" && <SupplyView />}
            {tab === "request" && <RequestView />}
            {tab === "chat" && <ChatView />}
            {tab === "settings" && <SettingsView />}
          </>
        )}
      </main>

      {notesOpen && (
        <div className="fixed inset-0 z-40 grid place-items-end bg-bg/70 p-3 sm:place-items-center" onMouseDown={() => setNotesOpen(false)}>
          <div
            className="max-h-[80dvh] w-full max-w-md overflow-y-auto rounded-card border border-line bg-surface p-4"
            role="dialog"
            aria-label="Уведомления"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Уведомления</h2>
              <Button variant="ghost" className="h-11 px-3" onClick={() => setNotesOpen(false)}>
                Закрыть
              </Button>
            </div>
            {notifications.length === 0 && <p className="text-muted">Пока пусто. Любое действие появится здесь и в шторке телефона.</p>}
            <ul className="grid gap-2">
              {notifications.map((n) => (
                <li key={n.id} className="rounded-xl bg-surface-2 px-3 py-3">
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-sm">{n.body}</p>
                  <p className="mt-1 text-xs text-muted">{formatWhen(n.createdAt)}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function UserCard() {
  const me = useMe();
  const users = useStore((s) => s.users);
  const signIn = useStore((s) => s.signIn);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  if (!me) return null;
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface-2 p-2 text-left"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-fg">
          {me.name.charAt(0)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{me.email}</span>
          <span className="block truncate text-xs text-muted">
            {me.name} · {me.role}
          </span>
        </span>
      </button>
      {open && (
        <div className="absolute right-0 bottom-full left-0 z-20 mb-2 grid gap-1 rounded-xl border border-line bg-surface p-1">
          {users.map((u) => (
            <button
              key={u.id}
              type="button"
              className="rounded-lg px-3 py-2 text-left hover:bg-surface-2"
              onClick={() => {
                signIn(u.id);
                setOpen(false);
              }}
            >
              <span className="block truncate text-sm font-semibold">{u.name}</span>
              <span className="text-xs text-muted">{u.role}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function countChatUnread(
  userId: string | null,
  chats: { id: string; memberIds: string[] }[],
  messages: { chatId: string; authorId: string; createdAt: number }[],
  readAt: Record<string, Record<string, number>>,
) {
  if (!userId) return 0;
  const mine = readAt[userId] ?? {};
  let total = 0;
  for (const chat of chats) {
    if (!chat.memberIds.includes(userId)) continue;
    const seen = mine[chat.id] ?? 0;
    for (const message of messages) {
      if (message.chatId === chat.id && message.authorId !== userId && message.createdAt > seen) total += 1;
    }
  }
  return total;
}
