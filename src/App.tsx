import { CheckSquare, House, Plus, Sprout, Wallet } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { GoalSheet, HabitSheet, SettingsSheet, TaskSheet, TxSheet } from "./components/forms";
import { Sheet } from "./components/ui";
import type { Goal, Habit, Task, TxType } from "./lib/types";
import { Dashboard } from "./screens/Dashboard";
import { Habits } from "./screens/Habits";
import { Money } from "./screens/Money";
import { Tasks } from "./screens/Tasks";

export type Tab = "akey" | "abitid" | "tach" | "lajan";

type SheetState =
  | { type: "habit"; habit?: Habit | null }
  | { type: "task"; task?: Task | null }
  | { type: "tx"; txType: TxType; goalId?: string | null }
  | { type: "goal"; goal?: Goal | null }
  | { type: "settings" }
  | { type: "quick" }
  | null;

type Ctx = {
  open: (s: Exclude<SheetState, null>) => void;
  go: (t: Tab) => void;
};

const AppCtx = createContext<Ctx>({ open: () => {}, go: () => {} });
export const useApp = () => useContext(AppCtx);

const TABS: { id: Tab; label: string; icon: typeof House }[] = [
  { id: "akey", label: "Akèy", icon: House },
  { id: "abitid", label: "Abitid", icon: Sprout },
  { id: "tach", label: "Tach", icon: CheckSquare },
  { id: "lajan", label: "Lajan", icon: Wallet },
];

function tabFromHash(): Tab {
  const h = location.hash.replace(/^#\/?/, "") as Tab;
  return TABS.some((t) => t.id === h) ? h : "akey";
}

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [sheet, setSheet] = useState<SheetState>(null);
  // Keep the last sheet's props while it animates closed.
  const [last, setLast] = useState<Exclude<SheetState, null>>({ type: "quick" });

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = useCallback((t: Tab) => {
    if (t !== tabFromHash()) location.hash = t === "akey" ? "" : `/${t}`;
    setTab(t);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  const open = useCallback((s: Exclude<SheetState, null>) => {
    setLast(s);
    setSheet(s);
  }, []);
  const close = useCallback(() => setSheet(null), []);

  const cur = sheet ?? last;
  const is = (t: Exclude<SheetState, null>["type"]) => sheet?.type === t;

  return (
    <AppCtx.Provider value={{ open, go }}>
      <div className="grain" aria-hidden />
      <main className="app" key={tab}>
        {tab === "akey" && <Dashboard />}
        {tab === "abitid" && <Habits />}
        {tab === "tach" && <Tasks />}
        {tab === "lajan" && <Money />}
      </main>

      <nav className="tabbar" aria-label="Navigasyon">
        {TABS.slice(0, 2).map((t) => (
          <TabButton key={t.id} t={t} active={tab === t.id} onClick={() => go(t.id)} />
        ))}
        <button className="tab-add" onClick={() => open({ type: "quick" })} aria-label="Ajoute">
          <Plus size={24} strokeWidth={2.4} />
        </button>
        {TABS.slice(2).map((t) => (
          <TabButton key={t.id} t={t} active={tab === t.id} onClick={() => go(t.id)} />
        ))}
      </nav>

      <QuickAdd open={is("quick")} onClose={close} onPick={open} />
      <HabitSheet open={is("habit")} habit={cur.type === "habit" ? cur.habit : null} onClose={close} />
      <TaskSheet open={is("task")} task={cur.type === "task" ? cur.task : null} onClose={close} />
      <TxSheet open={is("tx")} initialType={cur.type === "tx" ? cur.txType : "expense"} goalId={cur.type === "tx" ? cur.goalId : null} onClose={close} />
      <GoalSheet open={is("goal")} goal={cur.type === "goal" ? cur.goal : null} onClose={close} />
      <SettingsSheet open={is("settings")} onClose={close} />
    </AppCtx.Provider>
  );
}

function TabButton({ t, active, onClick }: { t: (typeof TABS)[number]; active: boolean; onClick: () => void }) {
  const I = t.icon;
  return (
    <button className={`tab ${active ? "is-on" : ""}`} onClick={onClick} aria-current={active ? "page" : undefined}>
      <I size={21} strokeWidth={active ? 2.3 : 1.9} />
      <span>{t.label}</span>
    </button>
  );
}

function QuickAdd({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (s: Exclude<SheetState, null>) => void }) {
  const items: { label: string; sub: string; cls: string; s: Exclude<SheetState, null> }[] = [
    { label: "Tach", sub: "Yon bagay pou fè", cls: "q-task", s: { type: "task" } },
    { label: "Abitid", sub: "Yon bagay chak jou", cls: "q-habit", s: { type: "habit" } },
    { label: "Depans", sub: "Kòb ki soti", cls: "q-expense", s: { type: "tx", txType: "expense" } },
    { label: "Epay", sub: "Kòb sou kote", cls: "q-saving", s: { type: "tx", txType: "saving" } },
  ];
  return (
    <Sheet open={open} onClose={onClose} title="Kisa w ap ajoute?">
      <div className="quick-grid">
        {items.map((it, i) => (
          <button key={it.label} className={`quick ${it.cls}`} style={{ ["--i" as string]: i }} onClick={() => onPick(it.s)}>
            <strong>{it.label}</strong>
            <span>{it.sub}</span>
          </button>
        ))}
      </div>
      <button className="quick-income" onClick={() => onPick({ type: "tx", txType: "income" })}>
        + Kòb ki antre (salè, transfè, biznis…)
      </button>
    </Sheet>
  );
}
