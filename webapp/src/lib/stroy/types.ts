export const APP_VERSION = "31.9.0";

export const UNITS = [
  { id: "шт", label: "шт" },
  { id: "т", label: "тонна" },
  { id: "кг", label: "кг" },
  { id: "г", label: "г" },
  { id: "м", label: "м" },
  { id: "м2", label: "м²" },
  { id: "м3", label: "м³" },
  { id: "л", label: "л" },
  { id: "уп", label: "упаковка" },
  { id: "компл", label: "комплект" },
  { id: "меш", label: "мешок" },
  { id: "рул", label: "рулон" },
] as const;

export type UnitId = (typeof UNITS)[number]["id"];

export const ROLES = ["Снабжение", "Кладовщик", "Снабженец", "Прораб"] as const;

export const STAGES = ["заявка", "договор", "в пути", "получено", "закрыто"] as const;
export type Stage = (typeof STAGES)[number];

export const CONDITIONS = [
  { id: "ok", label: "исправен" },
  { id: "repair", label: "в ремонте" },
  { id: "retired", label: "списан" },
] as const;
export type Condition = (typeof CONDITIONS)[number]["id"];

export type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type Material = {
  id: string;
  name: string;
  qty: number;
  unit: UnitId;
  minQty: number;
};

export type ToolItem = {
  id: string;
  name: string;
  qty: number;
  condition: Condition;
  holderId: string;
};

export type Delivery = {
  id: string;
  title: string;
  supplier: string;
  contractNo: string;
  stage: Stage;
  date: string;
  amount: number;
  items: string;
  note: string;
  fileName: string;
};

export type RequestLine = {
  material: string;
  qty: number;
  unit: UnitId;
  price: number;
};

export type RequestDoc = {
  id: string;
  authorId: string;
  toUserId: string;
  urgent: boolean;
  deadline: string;
  comment: string;
  status: "new" | "done";
  createdAt: number;
  lines: RequestLine[];
};

export type Chat = {
  id: string;
  type: "dm" | "group";
  title: string;
  memberIds: string[];
  createdAt: number;
};

export type Message = {
  id: string;
  chatId: string;
  authorId: string;
  text: string;
  createdAt: number;
};

export type Note = {
  id: string;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
  chatId?: string;
};

export function unitLabel(id: string) {
  return UNITS.find((u) => u.id === id)?.label ?? id;
}

export function conditionLabel(id: string) {
  return CONDITIONS.find((c) => c.id === id)?.label ?? id;
}
