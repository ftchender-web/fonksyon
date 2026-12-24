import { Camera, Download, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { COLORS, EXPENSE_CATS, HABIT_ICONS, INCOME_CATS } from "../lib/catalog";
import { addDays, DAYS_LETTER, relativeDay, today } from "../lib/date";
import { money } from "../lib/format";
import { goalSaved } from "../lib/stats";
import { actions, useStore } from "../lib/store";
import type { Goal, Habit, Task, TxType } from "../lib/types";
import { Avatar, parseAmount, Segmented, Sheet } from "./ui";

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function Actions({ onDelete, submitLabel = "Anrejistre", disabled }: { onDelete?: () => void; submitLabel?: string; disabled?: boolean }) {
  return (
    <div className="form-actions">
      {onDelete && (
        <button type="button" className="btn btn-ghost danger" onClick={onDelete}>
          <Trash2 size={17} /> Efase
        </button>
      )}
      <button type="submit" className="btn btn-primary" disabled={disabled}>
        {submitLabel}
      </button>
    </div>
  );
}

/* ------------------------------ Habit ------------------------------ */

export function HabitSheet({ open, habit, onClose }: { open: boolean; habit?: Habit | null; onClose: () => void }) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("sprout");
  const [color, setColor] = useState("clay");
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName(habit?.name ?? "");
    setIcon(habit?.icon ?? "sprout");
    setColor(habit?.color ?? "clay");
    setDays(habit?.days?.length ? habit.days : [0, 1, 2, 3, 4, 5, 6]);
    if (!habit) window.setTimeout(() => input.current?.focus(), 350);
  }, [open, habit]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || days.length === 0) return;
    actions.saveHabit({ id: habit?.id, name, icon, color, days });
    onClose();
  };

  const toggleDay = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));
  const order = [1, 2, 3, 4, 5, 6, 0];

  return (
    <Sheet open={open} onClose={onClose} title={habit ? "Modifye abitid la" : "Nouvo abitid"}>
      <form onSubmit={submit} className="form">
        <Field label="Non">
          <input ref={input} className="input input-lg" value={name} onChange={(e) => setName(e.target.value)} placeholder="Egz. Li 10 paj chak maten" maxLength={60} />
        </Field>

        <Field label="Ki jou?" hint={days.length === 7 ? "Chak jou" : days.length === 0 ? "Chwazi omwen yon jou" : `${days.length} jou pa semèn`}>
          <div className="days-pick">
            {order.map((d) => (
              <button key={d} type="button" className={days.includes(d) ? "is-on" : ""} onClick={() => toggleDay(d)} aria-pressed={days.includes(d)}>
                {DAYS_LETTER[d]}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Koulè">
          <div className="swatches">
            {Object.entries(COLORS).map(([k, c]) => (
              <button key={k} type="button" className={`swatch ${color === k ? "is-on" : ""}`} style={{ background: c.v }} onClick={() => setColor(k)} aria-label={c.label} />
            ))}
          </div>
        </Field>

        <Field label="Ikòn">
          <div className="icon-grid">
            {Object.entries(HABIT_ICONS).map(([k, I]) => (
              <button
                key={k}
                type="button"
                className={icon === k ? "is-on" : ""}
                style={icon === k ? { background: COLORS[color]?.v, color: "var(--paper)" } : undefined}
                onClick={() => setIcon(k)}
                aria-label={k}
              >
                <I size={19} />
              </button>
            ))}
          </div>
        </Field>

        <Actions
          disabled={!name.trim() || days.length === 0}
          onDelete={
            habit
              ? () => {
                  if (confirm(`Efase "${habit.name}"? Tout istwa li ap disparèt.`)) {
                    actions.deleteHabit(habit.id);
                    onClose();
                  }
                }
              : undefined
          }
          submitLabel={habit ? "Anrejistre" : "Ajoute abitid la"}
        />
      </form>
    </Sheet>
  );
}

/* ------------------------------- Task ------------------------------ */

export function TaskSheet({ open, task, onClose }: { open: boolean; task?: Task | null; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [due, setDue] = useState<string | null>(null);
  const [priority, setPriority] = useState<0 | 1 | 2>(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setNote(task?.note ?? "");
    setDue(task ? task.due : today());
    setPriority(task?.priority ?? 0);
    if (!task) window.setTimeout(() => input.current?.focus(), 350);
  }, [open, task]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    actions.saveTask({ id: task?.id, title, note, due, priority });
    onClose();
  };

  const t = today();
  const quick: { label: string; v: string | null }[] = [
    { label: "Jodi a", v: t },
    { label: "Demen", v: addDays(t, 1) },
    { label: "Semèn pwochèn", v: addDays(t, 7) },
    { label: "San dat", v: null },
  ];

  return (
    <Sheet open={open} onClose={onClose} title={task ? "Modifye tach la" : "Nouvo tach"}>
      <form onSubmit={submit} className="form">
        <Field label="Kisa pou fè?">
          <input ref={input} className="input input-lg" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Egz. Peye kouran EDH" maxLength={120} />
        </Field>
        <Field label="Dat" hint={due ? relativeDay(due) : "Pa gen dat"}>
          <div className="chips">
            {quick.map((q) => (
              <button key={q.label} type="button" className={`chip ${due === q.v ? "is-on" : ""}`} onClick={() => setDue(q.v)}>
                {q.label}
              </button>
            ))}
            <input type="date" className="chip chip-date" value={due ?? ""} onChange={(e) => setDue(e.target.value || null)} aria-label="Chwazi yon dat" />
          </div>
        </Field>
        <Field label="Enpòtans">
          <Segmented
            value={String(priority) as "0" | "1" | "2"}
            onChange={(v) => setPriority(Number(v) as 0 | 1 | 2)}
            options={[
              { value: "0", label: "Nòmal" },
              { value: "1", label: "Enpòtan" },
              { value: "2", label: "Ijan" },
            ]}
          />
        </Field>
        <Field label="Nòt (opsyonèl)">
          <textarea className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Detay, adrès, nimewo…" />
        </Field>
        <Actions
          disabled={!title.trim()}
          onDelete={
            task
              ? () => {
                  actions.deleteTask(task.id);
                  onClose();
                }
              : undefined
          }
          submitLabel={task ? "Anrejistre" : "Ajoute tach la"}
        />
      </form>
    </Sheet>
  );
}

/* -------------------------------- Money ---------------------------- */

export function TxSheet({
  open,
  initialType = "expense",
  goalId: initialGoal,
  onClose,
}: {
  open: boolean;
  initialType?: TxType;
  goalId?: string | null;
  onClose: () => void;
}) {
  const s = useStore();
  const [type, setType] = useState<TxType>(initialType);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("food");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today());
  const [goalId, setGoalId] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setType(initialType);
    setAmount("");
    setNote("");
    setDate(today());
    setCategory(initialType === "income" ? "salary" : "food");
    setGoalId(initialGoal ?? s.goals[0]?.id ?? null);
    window.setTimeout(() => input.current?.focus(), 350);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialType, initialGoal]);

  const value = parseAmount(amount);
  const valid = Number.isFinite(value) && value > 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    actions.saveTx({
      type,
      amount: value,
      category: type === "saving" ? "saving" : category,
      note: note.trim(),
      date,
      goalId: type === "saving" ? goalId : null,
    });
    onClose();
  };

  const cats = type === "income" ? INCOME_CATS : EXPENSE_CATS;
  const titles: Record<TxType, string> = { expense: "Nouvo depans", income: "Kòb ki antre", saving: "Mete kòb sou kote" };

  return (
    <Sheet open={open} onClose={onClose} title={titles[type]}>
      <form onSubmit={submit} className="form">
        <Segmented
          value={type}
          onChange={(v) => {
            setType(v);
            setCategory(v === "income" ? "salary" : "food");
          }}
          options={[
            { value: "expense", label: "Depans" },
            { value: "income", label: "Antre" },
            { value: "saving", label: "Epay" },
          ]}
        />
        <div className={`amount-input t-${type}`}>
          <input
            ref={input}
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.,\s]/g, ""))}
            placeholder="0"
            aria-label="Montan"
            style={{ width: `calc(${Math.max(1, amount.length)}ch + 0.3em)` }}
          />
          <span>{s.settings.currency === "USD" ? "USD" : "HTG"}</span>
        </div>

        {type === "saving" ? (
          <Field label="Pou ki objektif?">
            <div className="chips">
              <button type="button" className={`chip ${goalId === null ? "is-on" : ""}`} onClick={() => setGoalId(null)}>
                Epay jeneral
              </button>
              {s.goals.map((g) => (
                <button key={g.id} type="button" className={`chip ${goalId === g.id ? "is-on" : ""}`} onClick={() => setGoalId(g.id)}>
                  <i className="dot" style={{ background: COLORS[g.color]?.v }} /> {g.name}
                </button>
              ))}
            </div>
          </Field>
        ) : (
          <Field label="Kategori">
            <div className="cat-grid">
              {cats.map((c) => (
                <button key={c.id} type="button" className={category === c.id ? "is-on" : ""} onClick={() => setCategory(c.id)}>
                  <c.icon size={18} />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </Field>
        )}

        <div className="row-2">
          <Field label="Dat">
            <input type="date" className="input" value={date} max={addDays(today(), 365)} onChange={(e) => setDate(e.target.value || today())} />
          </Field>
          <Field label="Nòt">
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Opsyonèl" maxLength={80} />
          </Field>
        </div>
        <Actions disabled={!valid} submitLabel="Anrejistre" />
      </form>
    </Sheet>
  );
}

export function GoalSheet({ open, goal, onClose }: { open: boolean; goal?: Goal | null; onClose: () => void }) {
  const s = useStore();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [color, setColor] = useState("sage");

  useEffect(() => {
    if (!open) return;
    setName(goal?.name ?? "");
    setTarget(goal ? String(goal.target) : "");
    setColor(goal?.color ?? "sage");
  }, [open, goal]);

  const t = parseAmount(target);
  const valid = name.trim() && Number.isFinite(t) && t > 0;
  const saved = goal ? goalSaved(s.txs, goal.id) : 0;

  return (
    <Sheet open={open} onClose={onClose} title={goal ? "Modifye objektif la" : "Nouvo objektif epay"}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          actions.saveGoal({ id: goal?.id, name: name.trim(), target: t, color });
          onClose();
        }}
      >
        <Field label="Pou kisa w ap sere kòb?">
          <input className="input input-lg" value={name} onChange={(e) => setName(e.target.value)} placeholder="Egz. Nouvo telefòn, lekòl timoun yo…" maxLength={50} />
        </Field>
        <Field label={`Kantite (${s.settings.currency})`} hint={goal ? `Ou deja sere ${money(saved, s.settings.currency)}` : undefined}>
          <input className="input" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value.replace(/[^\d.,\s]/g, ""))} placeholder="25000" />
        </Field>
        <Field label="Koulè">
          <div className="swatches">
            {Object.entries(COLORS).map(([k, c]) => (
              <button key={k} type="button" className={`swatch ${color === k ? "is-on" : ""}`} style={{ background: c.v }} onClick={() => setColor(k)} aria-label={c.label} />
            ))}
          </div>
        </Field>
        <Actions
          disabled={!valid}
          onDelete={
            goal
              ? () => {
                  if (confirm(`Efase objektif "${goal.name}"? Kòb ou te mete yo ap rete nan epay jeneral.`)) {
                    actions.deleteGoal(goal.id);
                    onClose();
                  }
                }
              : undefined
          }
        />
      </form>
    </Sheet>
  );
}

/* ------------------------------ Settings --------------------------- */

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferredPrompt: BIPEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BIPEvent;
  });
}

async function resizePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore();
  const [name, setName] = useState(s.settings.name);
  const [budget, setBudget] = useState(s.settings.budget ? String(s.settings.budget) : "");
  const [canInstall, setCanInstall] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const standalone = typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches;

  useEffect(() => {
    if (!open) return;
    setName(s.settings.name);
    setBudget(s.settings.budget ? String(s.settings.budget) : "");
    setCanInstall(Boolean(deferredPrompt));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const save = () => {
    const b = parseAmount(budget);
    actions.saveSettings({ name: name.trim(), budget: Number.isFinite(b) && b > 0 ? b : 0 });
    onClose();
  };

  const download = () => {
    const blob = new Blob([actions.exportData()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `chak-jou-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const sync = s.sync;
  const syncText =
    sync.status === "syncing"
      ? "Ap senkronize…"
      : sync.status === "offline"
        ? "Ou pa konekte. Tout bagay anrejistre sou aparèy la."
        : sync.status === "error"
          ? "Senkronizasyon an pa pase. N ap eseye ankò."
          : sync.lastSync
            ? `Dènye senkronizasyon: ${new Date(sync.lastSync).toLocaleTimeString("fr-HT", { hour: "2-digit", minute: "2-digit" })}`
            : "Poko senkronize";

  return (
    <Sheet open={open} onClose={onClose} title="Pwofil & paramèt">
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="profile-edit">
          <button type="button" className="photo-btn" onClick={() => file.current?.click()} aria-label="Chanje foto">
            <Avatar name={name} photo={s.settings.photo} size={84} />
            <span className="photo-badge">
              <Camera size={15} />
            </span>
          </button>
          <input
            ref={file}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                actions.saveSettings({ photo: await resizePhoto(f) });
              } catch {
                alert("Nou pa t ka li foto sa a.");
              }
              e.target.value = "";
            }}
          />
          <div className="grow">
            <Field label="Non ou">
              <input className="input input-lg" value={name} onChange={(e) => setName(e.target.value)} placeholder="Kijan pou n rele w?" maxLength={40} />
            </Field>
            {s.settings.photo && (
              <button type="button" className="link-btn" onClick={() => actions.saveSettings({ photo: null })}>
                Retire foto a
              </button>
            )}
          </div>
        </div>

        <Field label="Lajan">
          <Segmented
            value={s.settings.currency}
            onChange={(v) => actions.saveSettings({ currency: v })}
            options={[
              { value: "HTG", label: "Goud (HTG)" },
              { value: "USD", label: "Dola (USD)" },
            ]}
          />
        </Field>
        <Field label="Bidjè depans chak mwa" hint="Kite l vid si ou pa vle limit.">
          <input className="input" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^\d.,\s]/g, ""))} placeholder="Egz. 30000" />
        </Field>

        <div className="settings-card">
          <div className="settings-row">
            <div>
              <strong>Senkronizasyon</strong>
              <p>{syncText}</p>
            </div>
            <button type="button" className={`icon-btn ${sync.status === "syncing" ? "spin" : ""}`} onClick={() => actions.syncNow()} aria-label="Senkronize kounye a">
              <RefreshCw size={18} />
            </button>
          </div>
          <div className="settings-row">
            <div>
              <strong>Ekspòte done mwen</strong>
              <p>Telechaje yon kopi (JSON) tout abitid, tach ak depans ou.</p>
            </div>
            <button type="button" className="icon-btn" onClick={download} aria-label="Telechaje">
              <Download size={18} />
            </button>
          </div>
          {!standalone && (
            <div className="settings-row">
              <div>
                <strong>Enstale Chak Jou</strong>
                <p>
                  {canInstall
                    ? "Mete app la sou ekran akèy ou pou l mache menm san entènèt."
                    : "Sou iPhone: peze Pataje, epi « Sur l'écran d'accueil ». Sou Android: meni Chrome, « Installer l'application »."}
                </p>
              </div>
              {canInstall && (
                <button
                  type="button"
                  className="btn btn-small"
                  onClick={async () => {
                    await deferredPrompt?.prompt();
                    deferredPrompt = null;
                    setCanInstall(false);
                  }}
                >
                  Enstale
                </button>
              )}
            </div>
          )}
        </div>

        <Actions submitLabel="Anrejistre" />
      </form>
    </Sheet>
  );
}
