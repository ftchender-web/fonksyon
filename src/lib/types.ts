export type Kind = "habit" | "log" | "task" | "tx" | "goal" | "settings";

export type Rec<T = unknown> = {
  id: string;
  kind: Kind;
  data: T;
  deleted: boolean;
  updatedAt: number;
};

export type Habit = {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** Days of week the habit is scheduled (0 = Sunday). Empty/7 = every day. */
  days: number[];
  createdAt: number;
  /** Local date key (YYYY-MM-DD) the habit starts counting from. */
  start: string;
  order: number;
};

export type HabitLog = {
  id: string;
  habitId: string;
  date: string;
  done: boolean;
};

export type Task = {
  id: string;
  title: string;
  note?: string;
  due: string | null;
  priority: 0 | 1 | 2;
  done: boolean;
  doneAt: number | null;
  createdAt: number;
};

export type TxType = "expense" | "income" | "saving";

export type Tx = {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  note?: string;
  date: string;
  goalId?: string | null;
  createdAt: number;
};

export type Goal = {
  id: string;
  name: string;
  target: number;
  color: string;
  createdAt: number;
};

export type Settings = {
  name: string;
  photo: string | null;
  currency: "HTG" | "USD";
  budget: number;
};

export type SyncStatus = "idle" | "syncing" | "offline" | "error";
