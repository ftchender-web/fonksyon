import { addDays, dow, monthKey, today } from "./date";
import type { Snapshot } from "./store";
import type { Habit, Tx } from "./types";

export function isScheduled(h: Habit, date: string) {
  return date >= h.start && (h.days.length === 0 || h.days.length === 7 || h.days.includes(dow(date)));
}

export function habitDone(s: Snapshot, habitId: string, date: string) {
  return s.logs.get(habitId)?.has(date) ?? false;
}

/** Consecutive scheduled days completed, counting back from today (today is forgiven if not done yet). */
export function currentStreak(s: Snapshot, h: Habit): number {
  const done = s.logs.get(h.id);
  if (!done || done.size === 0) return 0;
  let d = today();
  if (isScheduled(h, d) && !done.has(d)) d = addDays(d, -1);
  let n = 0;
  for (let i = 0; i < 800 && d >= h.start; i++) {
    if (isScheduled(h, d)) {
      if (done.has(d)) n++;
      else break;
    } else if (done.has(d)) n++;
    d = addDays(d, -1);
  }
  return n;
}

export function bestStreak(s: Snapshot, h: Habit): number {
  const done = s.logs.get(h.id);
  if (!done || done.size === 0) return 0;
  let best = 0;
  let run = 0;
  const end = today();
  let d = h.start;
  for (let i = 0; i < 2000 && d <= end; i++) {
    if (isScheduled(h, d)) {
      if (done.has(d)) best = Math.max(best, ++run);
      else if (d !== end) run = 0;
    }
    d = addDays(d, 1);
  }
  return best;
}

export function dayProgress(s: Snapshot, date: string) {
  const scheduled = s.habits.filter((h) => isScheduled(h, date));
  const done = scheduled.filter((h) => habitDone(s, h.id, date)).length;
  return { total: scheduled.length, done, ratio: scheduled.length ? done / scheduled.length : 0 };
}

export function monthTotals(txs: Tx[], month: string) {
  let income = 0;
  let expense = 0;
  let saving = 0;
  const byCat = new Map<string, number>();
  for (const t of txs) {
    if (monthKey(t.date) !== month) continue;
    if (t.type === "income") income += t.amount;
    else if (t.type === "saving") saving += t.amount;
    else {
      expense += t.amount;
      byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
    }
  }
  const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  return { income, expense, saving, balance: income - expense - saving, cats };
}

export function goalSaved(txs: Tx[], goalId: string) {
  return txs.reduce((acc, t) => (t.type === "saving" && t.goalId === goalId ? acc + t.amount : acc), 0);
}

export function totalSaved(txs: Tx[]) {
  return txs.reduce((acc, t) => (t.type === "saving" ? acc + t.amount : acc), 0);
}

export function taskBuckets(s: Snapshot) {
  const t = today();
  const tomorrow = addDays(t, 1);
  const open = s.tasks.filter((x) => !x.done);
  const sortFn = (a: { priority: number; createdAt: number }, b: { priority: number; createdAt: number }) =>
    b.priority - a.priority || a.createdAt - b.createdAt;
  return {
    overdue: open.filter((x) => x.due && x.due < t).sort(sortFn),
    today: open.filter((x) => x.due === t).sort(sortFn),
    tomorrow: open.filter((x) => x.due === tomorrow).sort(sortFn),
    later: open.filter((x) => x.due && x.due > tomorrow).sort((a, b) => (a.due! < b.due! ? -1 : 1)),
    someday: open.filter((x) => !x.due).sort(sortFn),
    done: s.tasks.filter((x) => x.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0)),
  };
}
