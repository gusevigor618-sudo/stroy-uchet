import { useState } from "react";
import { Button, Card, FieldLabel, MenuSelect, QtyControl, fieldClass } from "@/components/stroy/ui";
import { useStore } from "@/lib/stroy/store";
import { CONDITIONS, type Condition } from "@/lib/stroy/types";

export function ToolsView() {
  const tools = useStore((s) => s.tools);
  const users = useStore((s) => s.users);
  const addTool = useStore((s) => s.addTool);
  const patchTool = useStore((s) => s.patchTool);
  const removeTool = useStore((s) => s.removeTool);
  const [name, setName] = useState("");
  const [qty, setQty] = useState("1");

  const holders = [{ id: "", label: "не выдан" }, ...users.map((u) => ({ id: u.id, label: `${u.name} · ${u.role}` }))];

  return (
    <div className="grid gap-4">
      <Card>
        <h2 className="text-lg font-bold">Новый инструмент</h2>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-[1fr_8rem_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            addTool({ name, qty: Number(qty.replace(",", ".")) || 1 });
            setName("");
            setQty("1");
          }}
        >
          <label>
            <FieldLabel>Название</FieldLabel>
            <input className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Перфоратор" />
          </label>
          <label>
            <FieldLabel>Штук</FieldLabel>
            <input className={fieldClass} value={qty} inputMode="decimal" onChange={(e) => setQty(e.target.value)} />
          </label>
          <div className="flex items-end">
            <Button type="submit">Добавить</Button>
          </div>
        </form>
      </Card>

      <div className="grid gap-3">
        {tools.length === 0 && <p className="text-muted">Инструмента пока нет.</p>}
        {tools.map((t) => (
          <Card key={t.id} className="grid gap-3">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold">{t.name}</p>
              <Button variant="danger" className="h-11 px-3" onClick={() => removeTool(t.id)}>
                Удалить
              </Button>
            </div>
            <QtyControl value={t.qty} onChange={(n) => patchTool(t.id, { qty: n })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel>Состояние</FieldLabel>
                <MenuSelect
                  label="Состояние"
                  value={t.condition}
                  options={[...CONDITIONS]}
                  onChange={(id) => patchTool(t.id, { condition: id as Condition })}
                />
              </div>
              <div>
                <FieldLabel>У кого</FieldLabel>
                <MenuSelect
                  label="У кого инструмент"
                  value={t.holderId}
                  options={holders}
                  onChange={(id) => patchTool(t.id, { holderId: id })}
                />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
