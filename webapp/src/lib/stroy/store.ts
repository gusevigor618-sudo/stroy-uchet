import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { chatTitle, round3, uid, formatQty } from "@/lib/stroy/format";
import { ping } from "@/lib/stroy/notify";
import {
  unitLabel,
  type Chat,
  type Condition,
  type Delivery,
  type Material,
  type Message,
  type Note,
  type RequestDoc,
  type ToolItem,
  type UnitId,
  type User,
} from "@/lib/stroy/types";

const U1 = "u-igor-supply";
const U2 = "u-igor-store";
const U3 = "u-mikael";
const DM12 = "dm:u-igor-store:u-igor-supply";
const DM13 = "dm:u-igor-supply:u-mikael";
const GROUP = "g-brigade";

const T1 = Date.UTC(2026, 11, 3, 20, 5);
const T2 = Date.UTC(2026, 11, 3, 20, 6);
const TGROUP = Date.UTC(2026, 11, 4, 6, 0);
const T3 = Date.UTC(2026, 11, 4, 16, 40);

type Data = {
  users: User[];
  currentUserId: string | null;
  materials: Material[];
  tools: ToolItem[];
  deliveries: Delivery[];
  requests: RequestDoc[];
  chats: Chat[];
  messages: Message[];
  readAt: Record<string, Record<string, number>>;
  notifications: Note[];
  systemNotif: boolean;
};

type Actions = {
  signIn: (id: string) => void;
  signOut: () => void;
  addUser: (input: { name: string; email: string; role: string }) => void;
  removeUser: (id: string) => void;
  addMaterial: (input: { name: string; qty: number; unit: UnitId; minQty: number }) => void;
  setMaterialQty: (id: string, qty: number) => void;
  removeMaterial: (id: string) => void;
  addTool: (input: { name: string; qty: number }) => void;
  patchTool: (id: string, patch: Partial<Pick<ToolItem, "qty" | "condition" | "holderId">>) => void;
  removeTool: (id: string) => void;
  saveDelivery: (draft: Omit<Delivery, "id"> & { id?: string }) => void;
  removeDelivery: (id: string) => void;
  addRequest: (input: Omit<RequestDoc, "id" | "createdAt" | "authorId" | "status">) => void;
  setRequestStatus: (id: string, status: RequestDoc["status"]) => void;
  openDirect: (otherId: string) => string;
  createGroup: (title: string, memberIds: string[]) => string;
  deleteChat: (id: string) => void;
  sendMessage: (chatId: string, text: string) => void;
  markChatRead: (chatId: string) => void;
  markNotesRead: () => void;
  setSystemNotif: (on: boolean) => void;
  logEvent: (title: string, body: string) => void;
};

export type StroyState = Data & Actions;

function note(title: string, body: string, list: Note[], chatId?: string): Note[] {
  const next: Note = { id: uid(), title, body, createdAt: Date.now(), read: false, chatId };
  return [next, ...list].slice(0, 60);
}

function seed(): Data {
  return {
    users: [
      { id: U1, name: "Гусев Игорь Владимирович", email: "gusev.igor618@gmail.com", role: "Снабжение" },
      { id: U2, name: "Гусев Игорь Владимирович", email: "gusev.igor618@gmail.com", role: "Кладовщик" },
      { id: U3, name: "Кекелашвили Микаел Вахтангович", email: "mikael@stroy.local", role: "Снабженец" },
    ],
    currentUserId: U1,
    materials: [
      { id: "m1", name: "Цемент М500", qty: 12, unit: "т", minQty: 5 },
      { id: "m2", name: "Арматура 12 мм", qty: 4.2, unit: "т", minQty: 1 },
      { id: "m3", name: "Кирпич рядовой", qty: 8000, unit: "шт", minQty: 500 },
      { id: "m4", name: "Песок", qty: 18, unit: "т", minQty: 6 },
      { id: "m5", name: "Доска 50×150", qty: 120, unit: "шт", minQty: 20 },
    ],
    tools: [
      { id: "t1", name: "Перфоратор", qty: 2, condition: "ok", holderId: U2 },
      { id: "t2", name: "Болгарка", qty: 3, condition: "ok", holderId: "" },
      { id: "t3", name: "Уровень 2 м", qty: 4, condition: "ok", holderId: "" },
      { id: "t4", name: "Бетономешалка", qty: 1, condition: "repair", holderId: "" },
    ],
    deliveries: [
      {
        id: "d1",
        title: "Поставка арматуры",
        supplier: "ООО «МеталлСтрой»",
        contractNo: "ДГ-14/26",
        stage: "договор",
        date: "2026-12-03",
        amount: 6000,
        items: "Арматура 12 мм — 1,2 т",
        note: "Оплата по счёту",
        fileName: "Договор_арматура.pdf",
      },
      {
        id: "d2",
        title: "Песок карьерный",
        supplier: "ООО «Карьер Севера»",
        contractNo: "ДГ-18/26",
        stage: "в пути",
        date: "2026-12-04",
        amount: 48000,
        items: "Песок — 20 т",
        note: "",
        fileName: "",
      },
    ],
    requests: [
      {
        id: "req-1",
        authorId: U1,
        toUserId: U2,
        urgent: true,
        deadline: "2026-12-05",
        comment: "На плиту перекрытия",
        status: "new",
        createdAt: T3,
        lines: [{ material: "Арматура 12 мм", qty: 1.2, unit: "т", price: 5000 }],
      },
    ],
    chats: [
      { id: DM13, type: "dm", title: "Кекелашвили Микаел Вахтангович", memberIds: [U1, U3], createdAt: T3 },
      { id: GROUP, type: "group", title: "Бригада", memberIds: [U1, U2, U3], createdAt: TGROUP },
      { id: DM12, type: "dm", title: "Гусев Игорь Владимирович", memberIds: [U1, U2], createdAt: T1 },
    ],
    messages: [
      { id: "msg-1", chatId: DM12, authorId: U2, text: "Привет", createdAt: T1 },
      { id: "msg-2", chatId: DM12, authorId: U1, text: "привет", createdAt: T2 },
      { id: "msg-3", chatId: GROUP, authorId: U3, text: "Завтра разгрузка в 8:00", createdAt: TGROUP },
      { id: "msg-4", chatId: DM13, authorId: U3, text: "Нужен песок, 20 тонн", createdAt: T3 },
    ],
    readAt: {
      [U1]: { [DM12]: T2, [GROUP]: TGROUP },
      [U2]: { [DM12]: T2 },
      [U3]: { [DM13]: T3 },
    },
    notifications: [],
    systemNotif: true,
  };
}

function announce(title: string, body: string, tag?: string) {
  ping(title, body, useStore.getState().systemNotif, tag);
}

export const useStore = create<StroyState>()(
  persist(
    (set, get) => ({
      ...seed(),

      signIn: (id) => {
        const user = get().users.find((u) => u.id === id);
        if (!user) return;
        set({ currentUserId: id });
        announce("Аккаунт", `Вы вошли как ${user.name} · ${user.role}`);
      },

      signOut: () => {
        set({ currentUserId: null });
        announce("Аккаунт", "Вы вышли");
      },

      addUser: (input) => {
        const name = input.name.trim();
        if (!name) return;
        const user: User = {
          id: uid(),
          name,
          email: input.email.trim() || "без почты",
          role: input.role,
        };
        const body = `${user.name} · ${user.role}`;
        set((s) => ({ users: [...s.users, user], notifications: note("Сотрудники", body, s.notifications) }));
        announce("Сотрудники", `Добавлен ${body}`);
      },

      removeUser: (id) => {
        const before = get();
        if (before.users.length <= 1) {
          announce("Сотрудники", "Нужен хотя бы один сотрудник");
          return;
        }
        const user = before.users.find((u) => u.id === id);
        if (!user) return;
        set((s) => {
          const drop = new Set(
            s.chats.filter((c) => c.type === "dm" && c.memberIds.includes(id)).map((c) => c.id),
          );
          return {
            users: s.users.filter((u) => u.id !== id),
            currentUserId: s.currentUserId === id ? null : s.currentUserId,
            chats: s.chats
              .filter((c) => !drop.has(c.id))
              .map((c) => ({ ...c, memberIds: c.memberIds.filter((m) => m !== id) })),
            messages: s.messages.filter((m) => !drop.has(m.chatId)),
            notifications: note("Сотрудники", `Удалён ${user.name}`, s.notifications),
          };
        });
        announce("Сотрудники", `Удалён ${user.name}`);
      },

      addMaterial: (input) => {
        const name = input.name.trim();
        if (!name) return;
        const item: Material = {
          id: uid(),
          name,
          qty: round3(Math.max(0, input.qty)),
          unit: input.unit,
          minQty: round3(Math.max(0, input.minQty)),
        };
        const body = `${item.name}: ${formatQty(item.qty)} ${unitLabel(item.unit)}`;
        set((s) => ({
          materials: [item, ...s.materials],
          notifications: note("Склад", body, s.notifications),
        }));
        announce("Склад", body);
      },

      setMaterialQty: (id, qty) => {
        const current = get().materials.find((m) => m.id === id);
        if (!current) return;
        const next = round3(Math.max(0, qty));
        if (next === current.qty) return;
        const body = `${current.name}: ${formatQty(next)} ${unitLabel(current.unit)}`;
        set((s) => ({
          materials: s.materials.map((m) => (m.id === id ? { ...m, qty: next } : m)),
          notifications: note("Склад", body, s.notifications),
        }));
        announce("Склад", body, `stock-${id}`);
      },

      removeMaterial: (id) => {
        const current = get().materials.find((m) => m.id === id);
        if (!current) return;
        set((s) => ({
          materials: s.materials.filter((m) => m.id !== id),
          notifications: note("Склад", `Удалено: ${current.name}`, s.notifications),
        }));
        announce("Склад", `Удалено: ${current.name}`);
      },

      addTool: (input) => {
        const name = input.name.trim();
        if (!name) return;
        const item: ToolItem = {
          id: uid(),
          name,
          qty: round3(Math.max(0, input.qty || 1)),
          condition: "ok",
          holderId: "",
        };
        set((s) => ({
          tools: [item, ...s.tools],
          notifications: note("Инструмент", item.name, s.notifications),
        }));
        announce("Инструмент", `Добавлено: ${item.name}`);
      },

      patchTool: (id, patch) => {
        const current = get().tools.find((t) => t.id === id);
        if (!current) return;
        const next = { ...current, ...patch };
        if (patch.qty !== undefined) next.qty = round3(Math.max(0, patch.qty));
        const body = `${next.name}: ${next.qty} шт · ${next.condition === "ok" ? "исправен" : next.condition === "repair" ? "в ремонте" : "списан"}`;
        set((s) => ({
          tools: s.tools.map((t) => (t.id === id ? next : t)),
          notifications: note("Инструмент", body, s.notifications),
        }));
        announce("Инструмент", body, `tool-${id}`);
      },

      removeTool: (id) => {
        const current = get().tools.find((t) => t.id === id);
        if (!current) return;
        set((s) => ({
          tools: s.tools.filter((t) => t.id !== id),
          notifications: note("Инструмент", `Удалено: ${current.name}`, s.notifications),
        }));
        announce("Инструмент", `Удалено: ${current.name}`);
      },

      saveDelivery: (draft) => {
        const title = draft.title.trim();
        if (!title) return;
        const id = draft.id || uid();
        const next: Delivery = {
          id,
          title,
          supplier: draft.supplier.trim(),
          contractNo: draft.contractNo.trim(),
          stage: draft.stage,
          date: draft.date,
          amount: Math.max(0, Math.round(draft.amount || 0)),
          items: draft.items.trim(),
          note: draft.note.trim(),
          fileName: draft.fileName.trim(),
        };
        const body = `${next.contractNo || "без номера"} · ${next.title}`;
        set((s) => {
          const exists = s.deliveries.some((d) => d.id === id);
          return {
            deliveries: exists
              ? s.deliveries.map((d) => (d.id === id ? next : d))
              : [next, ...s.deliveries],
            notifications: note("Снабжение", body, s.notifications),
          };
        });
        announce("Снабжение", `Договор сохранён целиком: ${body}`);
      },

      removeDelivery: (id) => {
        const current = get().deliveries.find((d) => d.id === id);
        if (!current) return;
        set((s) => ({
          deliveries: s.deliveries.filter((d) => d.id !== id),
          notifications: note("Снабжение", `Удалена поставка ${current.title}`, s.notifications),
        }));
        announce("Снабжение", `Удалена поставка ${current.title}`);
      },

      addRequest: (input) => {
        const me = get().currentUserId;
        if (!me) return;
        const lines = input.lines
          .map((l) => ({
            material: l.material.trim(),
            qty: round3(Math.max(0, l.qty)),
            unit: l.unit,
            price: Math.max(0, Math.round(l.price || 0)),
          }))
          .filter((l) => l.material && l.qty > 0);
        if (!lines.length || !input.toUserId) return;
        const doc: RequestDoc = {
          id: uid(),
          authorId: me,
          toUserId: input.toUserId,
          urgent: input.urgent,
          deadline: input.deadline,
          comment: input.comment.trim(),
          status: "new",
          createdAt: Date.now(),
          lines,
        };
        const who = get().users.find((u) => u.id === input.toUserId);
        const body = `${lines.length} поз. → ${who?.name ?? "сотрудник"}${doc.urgent ? " · срочно" : ""}`;
        set((s) => ({
          requests: [doc, ...s.requests],
          notifications: note("Заявка", body, s.notifications),
        }));
        announce("Заявка", body);
      },

      setRequestStatus: (id, status) => {
        const current = get().requests.find((r) => r.id === id);
        if (!current || current.status === status) return;
        const body = status === "done" ? "Заявка выполнена" : "Заявка снова в работе";
        set((s) => ({
          requests: s.requests.map((r) => (r.id === id ? { ...r, status } : r)),
          notifications: note("Заявка", body, s.notifications),
        }));
        announce("Заявка", body);
      },

      openDirect: (otherId) => {
        const me = get().currentUserId;
        if (!me || otherId === me) return "";
        const id = `dm:${[me, otherId].sort().join(":")}`;
        const exists = get().chats.some((c) => c.id === id);
        if (!exists) {
          const other = get().users.find((u) => u.id === otherId);
          const chat: Chat = {
            id,
            type: "dm",
            title: other?.name ?? "Чат",
            memberIds: [me, otherId],
            createdAt: Date.now(),
          };
          set((s) => ({ chats: [chat, ...s.chats] }));
        }
        return id;
      },

      createGroup: (title, memberIds) => {
        const me = get().currentUserId;
        if (!me) return "";
        const id = uid();
        const name = title.trim() || "Группа";
        const members = Array.from(new Set([me, ...memberIds]));
        const createdAt = Date.now();
        const chat: Chat = { id, type: "group", title: name, memberIds: members, createdAt };
        const message: Message = {
          id: uid(),
          chatId: id,
          authorId: me,
          text: "Группа создана",
          createdAt,
        };
        set((s) => ({
          chats: [chat, ...s.chats],
          messages: [...s.messages, message],
          readAt: {
            ...s.readAt,
            [me]: { ...s.readAt[me], [id]: createdAt },
          },
          notifications: note("Чат", `Группа «${name}» создана`, s.notifications, id),
        }));
        announce("Чат", `Группа «${name}» уже в списке`);
        return id;
      },

      deleteChat: (id) => {
        const s0 = get();
        const chat = s0.chats.find((c) => c.id === id);
        if (!chat) return;
        const title = chatTitle(chat, s0.users, s0.currentUserId);
        set((s) => ({
          chats: s.chats.filter((c) => c.id !== id),
          messages: s.messages.filter((m) => m.chatId !== id),
          notifications: note("Чат", `Удалён чат «${title}»`, s.notifications),
        }));
        announce("Чат", `Удалён чат «${title}»`);
      },

      sendMessage: (chatId, text) => {
        const body = text.trim().slice(0, 2000);
        const me = get().currentUserId;
        if (!me || !body) return;
        const chat = get().chats.find((c) => c.id === chatId);
        const message: Message = { id: uid(), chatId, authorId: me, text: body, createdAt: Date.now() };
        const label = chat ? chatTitle(chat, get().users, me) : "Чат";
        set((s) => ({
          messages: [...s.messages, message].slice(-400),
          readAt: { ...s.readAt, [me]: { ...s.readAt[me], [chatId]: message.createdAt } },
          notifications: note("Чат", `${label}: ${body}`, s.notifications, chatId),
        }));
        announce("Чат", `${label}: ${body}`);
      },

      markChatRead: (chatId) => {
        const me = get().currentUserId;
        if (!me) return;
        const stamp = Date.now();
        const prev = get().readAt[me]?.[chatId] ?? 0;
        const hasUnreadNote = get().notifications.some((n) => n.chatId === chatId && !n.read);
        if (stamp <= prev && !hasUnreadNote) return;
        set((s) => ({
          readAt: { ...s.readAt, [me]: { ...s.readAt[me], [chatId]: Math.max(stamp, prev) } },
          notifications: s.notifications.map((n) =>
            n.chatId === chatId && !n.read ? { ...n, read: true } : n,
          ),
        }));
      },

      markNotesRead: () => {
        set((s) => {
          if (s.notifications.every((n) => n.read)) return s;
          return { notifications: s.notifications.map((n) => (n.read ? n : { ...n, read: true })) };
        });
      },

      setSystemNotif: (on) => set({ systemNotif: on }),

      logEvent: (title, body) => {
        set((s) => ({ notifications: note(title, body, s.notifications) }));
        announce(title, body);
      },
    }),
    { name: "stroy-uchet", version: 1 },
  ),
);

export function useHydrated() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (useStore.persist.hasHydrated()) {
      setReady(true);
      return;
    }
    const unsub = useStore.persist.onFinishHydration(() => setReady(true));
    const timer = window.setTimeout(() => setReady(true), 500);
    return () => {
      unsub();
      window.clearTimeout(timer);
    };
  }, []);
  return ready;
}

export function useMe() {
  return useStore((s) => s.users.find((u) => u.id === s.currentUserId) ?? null);
}

export type { Condition };
