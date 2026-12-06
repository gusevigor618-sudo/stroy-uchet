import { useState } from "react";
import { ConfirmDialog } from "@/components/stroy/ui";
import { cn } from "@/components/stroy/ui";
import { useStore } from "@/lib/stroy/store";

export function StaffList({
  selectedId,
  onSelect,
}: {
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  const users = useStore((s) => s.users);
  const removeUser = useStore((s) => s.removeUser);
  const [pending, setPending] = useState<string | null>(null);
  const victim = users.find((u) => u.id === pending);

  return (
    <div className="grid gap-2">
      {users.map((u) => {
        const selected = selectedId === u.id;
        return (
          <div
            key={u.id}
            className={cn(
              "flex items-center gap-2 rounded-xl border p-2",
              selected ? "border-primary bg-primary/15" : "border-line bg-surface-2",
            )}
          >
            <button
              type="button"
              className="min-h-11 min-w-0 flex-1 px-2 text-left"
              onClick={() => onSelect?.(u.id)}
            >
              <span className="block truncate font-semibold">{u.name}</span>
              <span className="text-sm text-muted">{u.role}</span>
            </button>
            <button
              type="button"
              className="h-11 shrink-0 rounded-xl border border-danger/40 bg-danger/15 px-3 text-sm font-semibold text-danger"
              onClick={() => setPending(u.id)}
            >
              Удалить
            </button>
          </div>
        );
      })}
      {victim && (
        <ConfirmDialog
          title="Удалить сотрудника"
          text={`${victim.name} пропадёт из заявок и личных чатов.`}
          confirmLabel="Удалить"
          onClose={() => setPending(null)}
          onConfirm={() => {
            removeUser(victim.id);
            setPending(null);
          }}
        />
      )}
    </div>
  );
}
