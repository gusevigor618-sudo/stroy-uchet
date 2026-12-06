import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button, Card, FieldLabel, QtyControl, UnitGrid, fieldClass } from "@/components/stroy/ui";
import { formatQty } from "@/lib/stroy/format";
import { useStore } from "@/lib/stroy/store";
import { unitLabel, type UnitId } from "@/lib/stroy/types";

export function WarehouseView() {
  const materials = useStore((s) => s.materials);
  const addMaterial = useStore((s) => s.addMaterial);
  const setMaterialQty = useStore((s) => s.setMaterialQty);
  const removeMaterial = useStore((s) => s.removeMaterial);
  const [q, setQ] = useState("");
  const [name, setName] = useState("");
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState<UnitId>("т");
  const [minQty, setMinQty] = useState("0");

  const shown = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return materials;
    return materials.filter((m) => m.name.toLowerCase().includes(query));
  }, [materials, q]);

  return (
    <div className="grid gap-4">
      <Card>
        <h2 className="text-lg font-bold">Приход на склад</h2>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            addMaterial({
              name,
              qty: Number(qty.replace(",", ".")) || 0,
              unit,
              minQty: Number(minQty.replace(",", ".")) || 0,
            });
            setName("");
            setQty("1");
          }}
        >
          <label className="sm:col-span-2">
            <FieldLabel>Название</FieldLabel>
            <input className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Песок, арматура, цемент" />
          </label>
          <label>
            <FieldLabel>Количество</FieldLabel>
            <input className={fieldClass} value={qty} inputMode="decimal" onChange={(e) => setQty(e.target.value)} />
          </label>
          <div className="sm:col-span-2">
            <FieldLabel>Единица — штуки, тонны и другие</FieldLabel>
            <UnitGrid value={unit} onChange={setUnit} />
          </div>
          <label>
            <FieldLabel>Минимум</FieldLabel>
            <input className={fieldClass} value={minQty} inputMode="decimal" onChange={(e) => setMinQty(e.target.value)} />
          </label>
          <div className="flex items-end">
            <Button type="submit" className="w-full">
              Добавить
            </Button>
          </div>
        </form>
      </Card>

      <input
        className={fieldClass}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Найти материал"
        aria-label="Найти материал"
      />

      {shown.length === 0 && <p className="text-muted">На складе ничего не нашлось.</p>}

      <div className="grid gap-3">
        {shown.map((m) => {
          const low = m.minQty > 0 && m.qty < m.minQty;
          return (
            <Card key={m.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate font-semibold">{m.name}</p>
                <p className="text-sm text-muted">
                  {formatQty(m.qty)} {unitLabel(m.unit)}
                  {low ? " · ниже минимума" : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <QtyControl value={m.qty} onChange={(n) => setMaterialQty(m.id, n)} />
                <Button variant="danger" className="h-11 px-3" onClick={() => removeMaterial(m.id)} aria-label={`Удалить ${m.name}`}>
                  <Trash2 className="size-4" />
                  Удалить
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
