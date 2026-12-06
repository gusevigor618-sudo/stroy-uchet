import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, Paperclip, Send, Trash2, Users } from "lucide-react";
import { Button, ConfirmDialog, Modal, fieldClass } from "@/components/stroy/ui";
import { cn } from "@/components/stroy/ui";
import { chatTitle, countUnread, formatWhen } from "@/lib/stroy/format";
import { useMe, useStore } from "@/lib/stroy/store";

export function ChatView() {
  const me = useMe();
  const users = useStore((s) => s.users);
  const chats = useStore((s) => s.chats);
  const messages = useStore((s) => s.messages);
  const readAt = useStore((s) => s.readAt);
  const createGroup = useStore((s) => s.createGroup);
  const deleteChat = useStore((s) => s.deleteChat);
  const sendMessage = useStore((s) => s.sendMessage);
  const markChatRead = useStore((s) => s.markChatRead);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const uid = me?.id ?? "";
  const visible = useMemo(() => {
    return chats
      .filter((c) => uid && c.memberIds.includes(uid))
      .map((c) => {
        let activity = c.createdAt;
        for (const m of messages) if (m.chatId === c.id) activity = Math.max(activity, m.createdAt);
        return { chat: c, activity };
      })
      .sort((a, b) => b.activity - a.activity);
  }, [chats, messages, uid]);

  const active = visible.find((row) => row.chat.id === activeId)?.chat ?? null;
  const thread = messages.filter((m) => m.chatId === active?.id);

  useEffect(() => {
    if (!activeId) return;
    markChatRead(activeId);
  }, [activeId, messages.length, markChatRead]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [activeId, thread.length]);

  function unread(chatId: string) {
    if (!uid || chatId === activeId) return 0;
    return countUnread(messages, readAt[uid]?.[chatId] ?? 0, uid, chatId);
  }

  function openGroup() {
    const id = createGroup(groupName, members);
    setGroupOpen(false);
    setGroupName("");
    setMembers([]);
    if (id) setActiveId(id);
  }

  return (
    <div className="grid overflow-hidden rounded-card border border-line bg-surface lg:grid-cols-3">
      <div className={cn("flex min-h-96 flex-col border-line lg:border-r", active && "hidden lg:flex")}>
        <div className="flex items-center justify-between gap-2 border-b border-line p-3">
          <h2 className="font-bold">Чаты</h2>
          <Button className="h-11 px-3" onClick={() => setGroupOpen(true)}>
            <Users className="size-4" />
            Группа
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {visible.length === 0 && <p className="p-4 text-muted">Чатов пока нет. Создайте группу — она появится сразу.</p>}
          {visible.map(({ chat }) => {
            const title = chatTitle(chat, users, uid);
            const n = unread(chat.id);
            const other = users.find((u) => u.id === chat.memberIds.find((id) => id !== uid));
            const sub = chat.type === "group" ? "Группа" : (other?.role ?? "Личный чат");
            const selected = chat.id === activeId;
            return (
              <div key={chat.id} className={cn("flex items-center gap-2 border-b border-line px-2 py-2", selected && "bg-primary/15")}>
                <button
                  type="button"
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-3 px-1 text-left"
                  onClick={() => {
                    setActiveId(chat.id);
                    markChatRead(chat.id);
                  }}
                >
                  <span className={cn("grid size-11 shrink-0 place-items-center rounded-full font-bold", chat.type === "group" ? "bg-surface-2 text-primary" : "bg-primary text-primary-fg")}>
                    {chat.type === "group" ? <Users className="size-5" /> : title.charAt(0)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{title}</span>
                    <span className="text-sm text-muted">{sub}</span>
                  </span>
                  {n > 0 && (
                    <span className="grid h-6 min-w-6 place-items-center rounded-full bg-danger px-1 text-xs font-bold text-on-danger">
                      {n}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  aria-label={`Удалить чат ${title}`}
                  className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl border border-danger/40 bg-danger/15 px-3 text-sm font-semibold text-danger"
                  onClick={() => setPendingDelete(chat.id)}
                >
                  <Trash2 className="size-4" />
                  Удалить
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className={cn("flex h-[calc(100dvh-8.5rem)] min-h-96 flex-col lg:col-span-2 lg:h-[calc(100dvh-6rem)]", !active && "hidden lg:flex")}>
        {active ? (
          <>
            <div className="flex items-center gap-2 border-b border-line p-3">
              <button type="button" className="grid size-11 place-items-center rounded-xl border border-line lg:hidden" aria-label="К списку" onClick={() => setActiveId(null)}>
                <ChevronLeft className="size-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate font-bold">{chatTitle(active, users, uid)}</p>
                <p className="text-sm text-muted">{active.type === "group" ? "Групповой чат" : "Личный чат"}</p>
              </div>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
              {thread.map((m) => {
                const mine = m.authorId === uid;
                const author = users.find((u) => u.id === m.authorId);
                return (
                  <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[85%] rounded-2xl px-3 py-2", mine ? "bg-primary text-primary-fg" : "bg-surface-2 text-fg")}>
                      {!mine && active.type === "group" && <p className="text-xs font-semibold opacity-80">{author?.name}</p>}
                      <p className="break-words">{m.text}</p>
                      <p className={cn("mt-1 text-xs", mine ? "text-primary-fg/80" : "text-muted")}>{formatWhen(m.createdAt)}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>
            <form
              className="flex items-center gap-2 border-t border-line p-3"
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(active.id, text);
                setText("");
              }}
            >
              <label className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl border border-line" aria-label="Прикрепить файл">
                <Paperclip className="size-5" />
                <input
                  type="file"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) sendMessage(active.id, `Файл: ${file.name}`);
                    e.target.value = "";
                  }}
                />
              </label>
              <input
                className={fieldClass}
                value={text}
                placeholder="Сообщение"
                onChange={(e) => setText(e.target.value)}
              />
              <button type="submit" aria-label="Отправить" className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-fg">
                <Send className="size-5" />
              </button>
            </form>
          </>
        ) : (
          <div className="grid flex-1 place-items-center p-6 text-center text-muted">
            Выберите чат. Новая группа появляется в списке сразу, без ожидания.
          </div>
        )}
      </div>

      {groupOpen && (
        <Modal title="Новая группа" onClose={() => setGroupOpen(false)}>
          <label className="mb-1 block text-sm text-muted">Название</label>
          <input className={fieldClass} value={groupName} placeholder="Бригада" onChange={(e) => setGroupName(e.target.value)} />
          <p className="mt-4 mb-2 text-sm text-muted">Участники</p>
          <div className="grid gap-2">
            {users
              .filter((u) => u.id !== uid)
              .map((u) => {
                const on = members.includes(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setMembers((list) => (on ? list.filter((id) => id !== u.id) : [...list, u.id]))}
                    className={cn(
                      "flex h-12 items-center justify-between rounded-xl border px-3 text-left",
                      on ? "border-primary bg-primary/15" : "border-line",
                    )}
                  >
                    <span>
                      <span className="font-semibold">{u.name}</span>
                      <span className="ml-2 text-sm text-muted">{u.role}</span>
                    </span>
                    <span className="text-sm">{on ? "в группе" : "добавить"}</span>
                  </button>
                );
              })}
          </div>
          <Button className="mt-4 w-full" onClick={openGroup}>
            Создать сейчас
          </Button>
        </Modal>
      )}

      {pendingDelete && (
        <ConfirmDialog
          title="Удалить чат"
          text="Переписка пропадёт у вас на этом устройстве."
          confirmLabel="Удалить"
          onClose={() => setPendingDelete(null)}
          onConfirm={() => {
            deleteChat(pendingDelete);
            if (activeId === pendingDelete) setActiveId(null);
            setPendingDelete(null);
          }}
        />
      )}
    </div>
  );
}
