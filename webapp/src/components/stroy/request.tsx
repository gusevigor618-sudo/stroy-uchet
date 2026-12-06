import { useState } from "react";
import { Flame, Plus, Trash2 } from "lucide-react";
import { StaffList } from "@/components/stroy/staff";
import { Button, Card, FieldLabel, UnitGrid, fieldClass } from "@/components/stroy/ui";
import { cn } from "@/components/stroy/ui";
import { formatMoney, formatQty, localISODate } from "@/lib/stroy/format";
import { useMe, useStore } from "@/lib/stroy/store";
import { unitLabel, type RequestLine } from "@/lib/stroy/types";

function blankLine(): RequestLine {
  return { material: "", qty: 1, unit: "шт", price: 0 };
}

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return localISODate(d);
}

export function RequestView() {
  const me = useMe();
  const users = useStore((s) => s.users);
  const requests = useStore((s) => s.requests);
  const addRequest = useStore((s) => s.addRequest);
  const setRequestStatus = useStore((s) => s.setRequestStatus);
  const [lines, setLines] = useState<RequestLine[]>([blankLine()]);
  const [toUserId, setToUserId] = useState(() => users.find((u) => u.id !== me?.id)?.id ?? users[0]?.id ?? "");
  const [deadline, setDeadline] = useState(tomorrow);
  const [urgent, setUrgent] = useState(false);
  const [comment, setComment] = useState("");

  const positions = lines.filter((l) => l.material.trim() && l.qty > 0).length;
  const total = lines.reduce((sum, l) => sum + (l.qty > 0 ? l.qty * l.price : 0), 0);
  const ready = positions > 0 && Boolean(toUserId);

  function patch(i: number, next: Partial<RequestLine>) {
    setLines((rows) => rows.map((row, idx) => (idx === i ? { ...row, ...next } : row)));
  }

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Card className="xl:col-span-2">
        <h2 className="text-lg font-bold">Что нужно заказать</h2>
        <form
          className="mt-4 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ready) return;
            addRequest({ lines, toUserId, urgent, deadline, comment });
            setLines([blankLine()]);
            setComment("");
            setUrgent(false);
          }}
        >
          {lines.map((line, i) => (
            <div key={i} className="grid gap-3 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <FieldLabel>Материал</FieldLabel>
                <input
                  className={fieldClass}
                  value={line.material}
                  placeholder="Материал"
                  onChange={(e) => patch(i, { material: e.target.value })}
                />
              </label>
              <label>
                <FieldLabel>Количество</FieldLabel>
                <input
                  className={fieldClass}
                  inputMode="decimal"
                  value={String(line.qty)}
                  onChange={(e) => patch(i, { qty: Number(e.target.value.replace(",", ".")) || 0 })}
                />
              </label>
              <div className="sm:col-span-2">
                <FieldLabel>Единица — штуки, тонны и другие</FieldLabel>
                <UnitGrid value={line.unit} onChange={(id) => patch(i, { unit: id })} />
              </div>
              <label>
                <FieldLabel>Цена, ₽</FieldLabel>
                <input
                  className={fieldClass}
                  inputMode="numeric"
                  value={String(line.price)}
                  onChange={(e) => patch(i, { price: Number(e.target.value.replace(/\s/g, "")) || 0 })}
                />
              </label>
              <div className="flex items-end">
                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => setLines((rows) => (rows.length === 1 ? [blankLine()] : rows.filter((_, idx) => idx !== i)))}
                >
                  <Trash2 className="size-4" />
                  Убрать строку
                </Button>
              </div>
            </div>
          ))}
          <Button variant="ghost" onClick={() => setLines((rows) => [...rows, blankLine()])}>
            <Plus className="size-4" />
            Ещё позиция
          </Button>
          <Button type="submit" disabled={!ready} className="w-full">
            Отправить заявку
          </Button>
        </form>
      </Card>

      <div className="grid gap-4">
        <Card>
          <div className="flex items-center justify-between text-muted">
            <span>Позиций</span>
            <span className="font-semibold text-fg">{positions}</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
            <span className="text-lg font-bold">Итого</span>
            <span className="text-xl font-bold text-good">{formatMoney(total)}</span>
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 font-bold">Кому отправить</h2>
          <p className="mb-3 text-sm text-muted">Зарегистрированные сотрудники</p>
          <StaffList selectedId={toUserId} onSelect={setToUserId} />
        </Card>
        <Card>
          <h2 className="font-bold">Сроки и срочность</h2>
          <label className="mt-3 block">
            <FieldLabel>Нужно к дате</FieldLabel>
            <input type="date" className={fieldClass} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </label>
          <label className="mt-3 block">
            <FieldLabel>Комментарий</FieldLabel>
            <input className={fieldClass} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Куда везти" />
          </label>
          <button
            type="button"
            aria-pressed={urgent}
            onClick={() => setUrgent((v) => !v)}
            className={cn(
              "mt-3 flex h-12 w-full items-center gap-2 rounded-xl border px-3 font-semibold",
              urgent ? "border-danger bg-danger/15 text-danger" : "border-line bg-surface-2 text-muted",
            )}
          >
            <Flame className="size-4" />
            Срочно
          </button>
        </Card>
      </div>

      <div className="grid gap-3 xl:col-span-3">
        <h2 className="font-bold">Заявки</h2>
        {requests.length === 0 && <p className="text-muted">Заявок пока нет.</p>}
        {requests.map((r) => {
          const to = users.find((u) => u.id === r.toUserId);
          const sum = r.lines.reduce((n, l) => n + l.qty * l.price, 0);
          return (
            <Card key={r.id} className={r.urgent ? "border-danger/50" : undefined}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {to?.name ?? "Сотрудник удалён"}
                    {r.urgent ? " · срочно" : ""}
                  </p>
                  <p className="text-sm text-muted">
                    к {r.deadline || "—"} · {r.status === "done" ? "выполнено" : "новая"}
                  </p>
                </div>
                <p className="font-bold text-good">{formatMoney(sum)}</p>
              </div>
              <ul className="mt-2 text-sm text-muted">
                {r.lines.map((l, i) => (
                  <li key={i}>
                    {l.material} · {formatQty(l.qty)} {unitLabel(l.unit)}
                  </li>
                ))}
              </ul>
              {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
              {r.status === "new" ? (
                <Button className="mt-3" variant="ghost" onClick={() => setRequestStatus(r.id, "done")}>
                  Выполнено
                </Button>
              ) : (
                <Button className="mt-3" variant="ghost" onClick={() => setRequestStatus(r.id, "new")}>
                  Вернуть в работу
                </Button>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
