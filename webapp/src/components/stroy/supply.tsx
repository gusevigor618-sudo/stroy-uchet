import { useMemo, useState } from "react";
import { FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Card, ConfirmDialog, FieldLabel, MenuSelect, Modal, fieldClass } from "@/components/stroy/ui";
import { formatMoney, localISODate } from "@/lib/stroy/format";
import { useStore } from "@/lib/stroy/store";
import { STAGES, type Delivery, type Stage } from "@/lib/stroy/types";

type Draft = Omit<Delivery, "id"> & { id?: string };

function emptyDraft(): Draft {
  return {
    title: "",
    supplier: "",
    contractNo: "",
    stage: "договор",
    date: localISODate(),
    amount: 0,
    items: "",
    note: "",
    fileName: "",
  };
}

export function SupplyView() {
  const deliveries = useStore((s) => s.deliveries);
  const saveDelivery = useStore((s) => s.saveDelivery);
  const removeDelivery = useStore((s) => s.removeDelivery);
  const [stage, setStage] = useState<"all" | Stage>("all");
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pending, setPending] = useState<Delivery | null>(null);

  const shown = useMemo(() => {
    const query = q.trim().toLowerCase();
    return deliveries.filter((d) => {
      if (stage !== "all" && d.stage !== stage) return false;
      if (!query) return true;
      return [d.title, d.supplier, d.contractNo, d.fileName, d.items].join(" ").toLowerCase().includes(query);
    });
  }, [deliveries, q, stage]);

  const stageOptions = [{ id: "all" as const, label: "Все этапы" }, ...STAGES.map((id) => ({ id, label: id }))];

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          className={fieldClass}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Договор, поставщик, файл"
          aria-label="Поиск поставки"
        />
        <div className="sm:w-52">
          <MenuSelect label="Этап" value={stage} options={stageOptions} onChange={setStage} />
        </div>
        <Button className="sm:w-auto" onClick={() => setDraft(emptyDraft())}>
          <Plus className="size-4" />
          Поставка
        </Button>
      </div>

      {shown.length === 0 && <p className="text-muted">Поставок на этом этапе нет.</p>}

      <div className="grid gap-3">
        {shown.map((d) => (
          <Card key={d.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => setDraft(d)}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 text-sm font-semibold"
              >
                <FileText className="size-4 text-primary" />
                Договор{d.contractNo ? ` ${d.contractNo}` : ""}
              </button>
              <span className="rounded-full bg-surface-2 px-3 py-2 text-sm font-medium text-muted">{d.stage}</span>
            </div>
            <h3 className="mt-3 text-lg font-bold">{d.title}</h3>
            <p className="text-muted">{d.supplier || "Поставщик не указан"}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-surface-2 px-3 py-3">
                <p className="text-xs font-semibold tracking-widest text-muted">ДАТА</p>
                <p className="mt-1 font-semibold">{d.date || "—"}</p>
              </div>
              <div className="rounded-xl bg-surface-2 px-3 py-3">
                <p className="text-xs font-semibold tracking-widest text-muted">СУММА</p>
                <p className="mt-1 text-xl font-bold text-good">{formatMoney(d.amount)}</p>
              </div>
            </div>
            {d.items && <p className="mt-3 text-sm">{d.items}</p>}
            {d.note && <p className="mt-1 text-sm text-muted">{d.note}</p>}
            {d.fileName && <p className="mt-2 text-sm text-muted">Файл: {d.fileName}</p>}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button className="h-14" onClick={() => setDraft(d)}>
                <Pencil className="size-5" />
                Изменить весь договор
              </Button>
              <Button variant="danger" className="h-14" onClick={() => setPending(d)}>
                <Trash2 className="size-5" />
                Удалить
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {draft && (
        <Modal title={draft.id ? "Весь договор" : "Новая поставка"} onClose={() => setDraft(null)}>
          <p className="mb-4 text-sm text-muted">Меняется вся карточка: договор, сумма, состав и файл.</p>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              saveDelivery(draft);
              setDraft(null);
            }}
          >
            <label>
              <FieldLabel>Название</FieldLabel>
              <input className={fieldClass} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </label>
            <label>
              <FieldLabel>Поставщик</FieldLabel>
              <input className={fieldClass} value={draft.supplier} onChange={(e) => setDraft({ ...draft, supplier: e.target.value })} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <FieldLabel>Номер договора</FieldLabel>
                <input className={fieldClass} value={draft.contractNo} onChange={(e) => setDraft({ ...draft, contractNo: e.target.value })} />
              </label>
              <label>
                <FieldLabel>Дата</FieldLabel>
                <input type="date" className={fieldClass} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <FieldLabel>Сумма, ₽</FieldLabel>
                <input
                  className={fieldClass}
                  inputMode="numeric"
                  value={String(draft.amount)}
                  onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value.replace(/\s/g, "")) || 0 })}
                />
              </label>
              <div>
                <FieldLabel>Этап</FieldLabel>
                <MenuSelect
                  label="Этап поставки"
                  value={draft.stage}
                  options={STAGES.map((id) => ({ id, label: id }))}
                  onChange={(id) => setDraft({ ...draft, stage: id })}
                />
              </div>
            </div>
            <label>
              <FieldLabel>Состав</FieldLabel>
              <textarea
                className={`${fieldClass} h-24 py-3`}
                value={draft.items}
                onChange={(e) => setDraft({ ...draft, items: e.target.value })}
              />
            </label>
            <label>
              <FieldLabel>Комментарий</FieldLabel>
              <input className={fieldClass} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
            </label>
            <label>
              <FieldLabel>Файл договора</FieldLabel>
              <input
                className={fieldClass}
                value={draft.fileName}
                placeholder="Договор.pdf"
                onChange={(e) => setDraft({ ...draft, fileName: e.target.value })}
              />
              <input
                type="file"
                className="mt-2 block w-full text-sm text-muted"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setDraft({ ...draft, fileName: file.name });
                }}
              />
            </label>
            <Button type="submit">Сохранить всё</Button>
          </form>
        </Modal>
      )}

      {pending && (
        <ConfirmDialog
          title="Удалить поставку"
          text={`«${pending.title}» и данные договора будут удалены.`}
          confirmLabel="Удалить"
          onClose={() => setPending(null)}
          onConfirm={() => {
            removeDelivery(pending.id);
            setPending(null);
          }}
        />
      )}
    </div>
  );
}
