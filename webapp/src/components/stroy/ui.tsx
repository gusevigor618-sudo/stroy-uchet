import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { clsx, type ClassValue } from "clsx";
import { ChevronDown, Minus, Plus, X } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { UNITS, type UnitId } from "@/lib/stroy/types";

export function cn(...v: ClassValue[]) {
  return twMerge(clsx(v));
}

export const fieldClass =
  "h-12 w-full rounded-xl border border-line bg-surface-2 px-3 text-base text-fg outline-none placeholder:text-muted";

type Variant = "primary" | "ghost" | "danger";

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold transition-opacity disabled:opacity-50",
        variant === "primary" && "bg-primary text-primary-fg hover:opacity-90",
        variant === "ghost" && "border border-line bg-surface-2 text-fg",
        variant === "danger" && "border border-danger/40 bg-danger/15 text-danger",
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-card border border-line bg-surface p-4", className)}>{children}</section>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return <span className="mb-1.5 block text-sm font-medium text-muted">{children}</span>;
}

export function MenuSelect<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.id === value)?.label ?? value;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
        className={cn(fieldClass, "flex items-center justify-between gap-2 text-left")}
      >
        <span className="truncate">{current}</span>
        <ChevronDown className="size-4 shrink-0 text-muted" />
      </button>
      {open && (
        <ul className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-line bg-surface p-1 text-fg shadow-lg">
          {options.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                className={cn(
                  "flex h-11 w-full items-center rounded-lg px-3 text-left font-medium",
                  o.id === value ? "bg-primary text-primary-fg" : "text-fg hover:bg-surface-2",
                )}
                onClick={() => {
                  onChange(o.id);
                  setOpen(false);
                }}
              >
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function UnitGrid({ value, onChange }: { value: UnitId; onChange: (id: UnitId) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="group" aria-label="Единица измерения">
      {UNITS.map((u) => {
        const on = u.id === value;
        return (
          <button
            key={u.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(u.id)}
            className={cn(
              "h-11 rounded-xl border text-sm font-semibold",
              on ? "border-primary bg-primary text-primary-fg" : "border-line bg-surface-2 text-fg",
            )}
          >
            {u.label}
          </button>
        );
      })}
    </div>
  );
}

export function QtyControl({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const n = Number(text.replace(",", "."));
    if (Number.isFinite(n) && n >= 0) onChange(n);
    else setText(String(value));
  };
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Меньше"
        className="grid size-11 place-items-center rounded-xl border border-line bg-surface-2"
        onClick={() => onChange(Math.max(0, value - 1))}
      >
        <Minus className="size-4" />
      </button>
      <input
        className="h-11 w-20 rounded-xl border border-line bg-surface-2 text-center text-base text-fg"
        value={text}
        inputMode="decimal"
        aria-label="Количество"
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
      <button
        type="button"
        aria-label="Больше"
        className="grid size-11 place-items-center rounded-xl border border-line bg-surface-2"
        onClick={() => onChange(value + 1)}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-bg/70 p-3 sm:place-items-center"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-card border border-line bg-surface p-5"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            type="button"
            aria-label="Закрыть"
            onClick={onClose}
            className="grid size-11 shrink-0 place-items-center rounded-xl border border-line"
          >
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-muted">{text}</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Button variant="ghost" onClick={onClose}>
          Отмена
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
