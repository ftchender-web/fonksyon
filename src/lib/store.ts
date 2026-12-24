import { useSyncExternalStore } from "react";
import { today } from "./date";
import { uid } from "./format";
import type { Goal, Habit, HabitLog, Kind, Rec, Settings, SyncStatus, Task, Tx } from "./types";

/* ------------------------------------------------------------------ */
/* Local-first store: everything lives on the device first (works      */
/* offline), then syncs to Netlify Database through /api/sync.          */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = "chakjou:v1";

export const DEFAULT_SETTINGS: Settings = {
  name: "",
  photo: null,
  currency: "HTG",
  budget: 0,
};

type Persisted = {
  records: Rec[];
  dirty: string[];
  rev: number;
  lastSync: number | null;
};

export type Snapshot = {
  habits: Habit[];
  logs: Map<string, Set<string>>; // habitId -> set of done date keys
  tasks: Task[];
  txs: Tx[];
  goals: Goal[];
  settings: Settings;
  sync: { status: SyncStatus; lastSync: number | null; pending: number };
  ready: boolean;
};

let byId = new Map<string, Rec>();
let dirty = new Set<string>();
let rev = 0;
let lastSync: number | null = null;
let status: SyncStatus = typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "idle";
let snapshot: Snapshot = build();
const listeners = new Set<() => void>();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const p = JSON.parse(raw) as Persisted;
    byId = new Map(p.records.map((r) => [r.id, r]));
    dirty = new Set(p.dirty);
    rev = p.rev || 0;
    lastSync = p.lastSync ?? null;
  } catch (e) {
    console.warn("Could not read local data", e);
  }
}

let saveTimer: number | undefined;
function persist() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    const p: Persisted = { records: [...byId.values()], dirty: [...dirty], rev, lastSync };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch (e) {
      console.warn("Could not save local data", e);
    }
  }, 60);
}

function build(): Snapshot {
  const habits: Habit[] = [];
  const logs = new Map<string, Set<string>>();
  const tasks: Task[] = [];
  const txs: Tx[] = [];
  const goals: Goal[] = [];
  let settings = DEFAULT_SETTINGS;

  for (const r of byId.values()) {
    if (r.deleted) continue;
    switch (r.kind) {
      case "habit":
        habits.push(r.data as Habit);
        break;
      case "log": {
        const l = r.data as HabitLog;
        if (!l.done) break;
        let s = logs.get(l.habitId);
        if (!s) logs.set(l.habitId, (s = new Set()));
        s.add(l.date);
        break;
      }
      case "task":
        tasks.push(r.data as Task);
        break;
      case "tx":
        txs.push(r.data as Tx);
        break;
      case "goal":
        goals.push(r.data as Goal);
        break;
      case "settings":
        settings = { ...DEFAULT_SETTINGS, ...(r.data as Settings) };
        break;
    }
  }
  habits.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  tasks.sort((a, b) => a.createdAt - b.createdAt);
  txs.sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
  goals.sort((a, b) => a.createdAt - b.createdAt);

  return {
    habits,
    logs,
    tasks,
    txs,
    goals,
    settings,
    sync: { status, lastSync, pending: dirty.size },
    ready: true,
  };
}

function emit() {
  snapshot = build();
  listeners.forEach((l) => l());
}

function emitSyncOnly() {
  snapshot = { ...snapshot, sync: { status, lastSync, pending: dirty.size } };
  listeners.forEach((l) => l());
}

function write<T>(kind: Kind, id: string, data: T, deleted = false) {
  const prev = byId.get(id);
  // Keep timestamps strictly increasing per record so last-write-wins is deterministic.
  const updatedAt = Math.max(Date.now(), (prev?.updatedAt ?? 0) + 1);
  byId.set(id, { id, kind, data, deleted, updatedAt });
  dirty.add(id);
  persist();
  emit();
  scheduleSync();
}

/* --------------------------- public actions --------------------------- */

export const actions = {
  saveHabit(h: Partial<Habit> & { name: string }) {
    const existing = h.id ? (byId.get(h.id)?.data as Habit | undefined) : undefined;
    const habit: Habit = {
      id: h.id ?? uid(),
      name: h.name.trim(),
      icon: h.icon ?? existing?.icon ?? "sprout",
      color: h.color ?? existing?.color ?? "clay",
      days: h.days ?? existing?.days ?? [0, 1, 2, 3, 4, 5, 6],
      createdAt: existing?.createdAt ?? Date.now(),
      start: existing?.start ?? h.start ?? today(),
      order: existing?.order ?? h.order ?? snapshot.habits.length,
    };
    write("habit", habit.id, habit);
    return habit;
  },
  deleteHabit(id: string) {
    const r = byId.get(id);
    if (r) write("habit", id, r.data, true);
  },
  toggleHabit(habitId: string, date: string) {
    const id = `log:${habitId}:${date}`;
    const done = !snapshot.logs.get(habitId)?.has(date);
    write<HabitLog>("log", id, { id, habitId, date, done });
    // A check-in before the habit's start date moves the start back.
    const h = snapshot.habits.find((x) => x.id === habitId);
    if (done && h && date < h.start) write("habit", h.id, { ...h, start: date });
    return done;
  },

  saveTask(t: Partial<Task> & { title: string }) {
    const existing = t.id ? (byId.get(t.id)?.data as Task | undefined) : undefined;
    const task: Task = {
      id: t.id ?? uid(),
      title: t.title.trim(),
      note: t.note ?? existing?.note ?? "",
      due: t.due !== undefined ? t.due : existing?.due ?? null,
      priority: t.priority ?? existing?.priority ?? 0,
      done: t.done ?? existing?.done ?? false,
      doneAt: t.doneAt !== undefined ? t.doneAt : existing?.doneAt ?? null,
      createdAt: existing?.createdAt ?? Date.now(),
    };
    write("task", task.id, task);
    return task;
  },
  toggleTask(id: string) {
    const t = byId.get(id)?.data as Task | undefined;
    if (!t) return;
    const done = !t.done;
    write<Task>("task", id, { ...t, done, doneAt: done ? Date.now() : null });
  },
  deleteTask(id: string) {
    const r = byId.get(id);
    if (r) write("task", id, r.data, true);
  },
  clearDoneTasks() {
    for (const t of snapshot.tasks) if (t.done) actions.deleteTask(t.id);
  },

  saveTx(t: Omit<Tx, "id" | "createdAt"> & { id?: string }) {
    const existing = t.id ? (byId.get(t.id)?.data as Tx | undefined) : undefined;
    const tx: Tx = { ...t, id: t.id ?? uid(), createdAt: existing?.createdAt ?? Date.now() };
    write("tx", tx.id, tx);
    return tx;
  },
  deleteTx(id: string) {
    const r = byId.get(id);
    if (r) write("tx", id, r.data, true);
  },

  saveGoal(g: Omit<Goal, "id" | "createdAt"> & { id?: string }) {
    const existing = g.id ? (byId.get(g.id)?.data as Goal | undefined) : undefined;
    const goal: Goal = { ...g, id: g.id ?? uid(), createdAt: existing?.createdAt ?? Date.now() };
    write("goal", goal.id, goal);
    return goal;
  },
  deleteGoal(id: string) {
    const r = byId.get(id);
    if (r) write("goal", id, r.data, true);
  },

  saveSettings(patch: Partial<Settings>) {
    write("settings", "settings", { ...snapshot.settings, ...patch });
  },

  exportData() {
    return JSON.stringify(
      {
        app: "Chak Jou",
        exportedAt: new Date().toISOString(),
        habits: snapshot.habits,
        checkins: Object.fromEntries([...snapshot.logs].map(([k, v]) => [k, [...v].sort()])),
        tasks: snapshot.tasks,
        money: snapshot.txs,
        goals: snapshot.goals,
        settings: { ...snapshot.settings, photo: snapshot.settings.photo ? "(foto)" : null },
      },
      null,
      2,
    );
  },

  syncNow: () => sync(),
};

/* ------------------------------- sync --------------------------------- */

let syncing = false;
let again = false;
let syncTimer: number | undefined;

function scheduleSync(delay = 1200) {
  window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => void sync(), delay);
}

async function sync(): Promise<void> {
  if (syncing) {
    again = true;
    return;
  }
  if (!navigator.onLine) {
    status = "offline";
    emitSyncOnly();
    return;
  }
  syncing = true;
  status = "syncing";
  emitSyncOnly();

  try {
    let more = true;
    let first = true;
    while (more) {
      const pushed = first ? [...dirty].map((id) => byId.get(id)).filter(Boolean) as Rec[] : [];
      first = false;
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ since: rev, changes: pushed }),
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { rev: number; more: boolean; records: (Rec & { rev: number })[] };

      for (const p of pushed) {
        const cur = byId.get(p.id);
        if (cur && cur.updatedAt === p.updatedAt) dirty.delete(p.id);
      }
      let changed = false;
      for (const r of body.records) {
        const local = byId.get(r.id);
        if (local && dirty.has(r.id) && local.updatedAt > r.updatedAt) continue;
        if (!local || r.updatedAt >= local.updatedAt) {
          if (!local || local.updatedAt !== r.updatedAt || local.deleted !== r.deleted) changed = true;
          byId.set(r.id, { id: r.id, kind: r.kind, data: r.data, deleted: r.deleted, updatedAt: r.updatedAt });
        }
      }
      rev = Math.max(rev, body.rev);
      more = body.more;
      if (changed) emit();
    }
    lastSync = Date.now();
    status = "idle";
  } catch (e) {
    console.warn("Sync failed", e);
    status = navigator.onLine ? "error" : "offline";
  } finally {
    syncing = false;
    persist();
    emitSyncOnly();
    if (again) {
      again = false;
      scheduleSync(300);
    }
  }
}

/* ------------------------------ wiring -------------------------------- */

export function initStore() {
  load();
  emit();
  void sync();
  window.addEventListener("online", () => void sync());
  window.addEventListener("offline", () => {
    status = "offline";
    emitSyncOnly();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void sync();
  });
  window.setInterval(() => {
    if (document.visibilityState === "visible") void sync();
  }, 60_000);
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot);
}
