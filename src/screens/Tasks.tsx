import { ArrowUp, ChevronDown, Flag } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useApp } from "../App";
import { relativeDay, today } from "../lib/date";
import { taskBuckets } from "../lib/stats";
import { actions, useStore } from "../lib/store";
import type { Task } from "../lib/types";
import { CheckCircle, Empty } from "../components/ui";

export function Tasks() {
  const s = useStore();
  const { open } = useApp();
  const [draft, setDraft] = useState("");
  const [showDone, setShowDone] = useState(false);
  const b = taskBuckets(s);
  const openCount = s.tasks.length - b.done.length;
  const doneToday = b.done.filter((x) => x.doneAt && new Date(x.doneAt).toDateString() === new Date().toDateString()).length;

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    actions.saveTask({ title: draft, due: today() });
    setDraft("");
  };

  const groups: { key: string; label: string; items: Task[]; tone?: string }[] = [
    { key: "overdue", label: "An reta", items: b.overdue, tone: "late" },
    { key: "today", label: "Jodi a", items: b.today },
    { key: "tomorrow", label: "Demen", items: b.tomorrow },
    { key: "later", label: "Pita", items: b.later },
    { key: "someday", label: "San dat", items: b.someday },
  ].filter((g) => g.items.length);

  let idx = 3;

  return (
    <div className="screen">
      <header className="page-head reveal" style={{ ["--i" as string]: 0 }}>
        <div>
          <p className="eyebrow">
            {openCount} ap tann · {doneToday} fini jodi a
          </p>
          <h1 className="display">Tach</h1>
        </div>
      </header>

      <form className="quick-task reveal" style={{ ["--i" as string]: 1 }} onSubmit={add}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ajoute yon tach pou jodi a…" maxLength={120} aria-label="Nouvo tach" />
        <button type="button" className="link-btn" onClick={() => open({ type: "task" })}>
          Detay
        </button>
        <button type="submit" className="send" disabled={!draft.trim()} aria-label="Ajoute">
          <ArrowUp size={18} strokeWidth={2.5} />
        </button>
      </form>

      {openCount === 0 && b.done.length === 0 && (
        <div className="reveal" style={{ ["--i" as string]: 2 }}>
          <Empty title="Tèt ou lib.">
            <p>Ekri tout sa ou gen pou fè isit la, epi koche yo youn pa youn.</p>
          </Empty>
        </div>
      )}

      {openCount === 0 && b.done.length > 0 && (
        <div className="all-done reveal" style={{ ["--i" as string]: 2 }}>
          <strong>Ou fini tout tach ou yo.</strong>
          <span>Pran yon ti souf.</span>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.key} className="task-group">
          <h3 className={`section-label ${g.tone ?? ""}`}>
            {g.label} <span>{g.items.length}</span>
          </h3>
          <ul className="task-list">
            {g.items.map((x) => (
              <TaskRow key={x.id} task={x} i={idx++} onEdit={() => open({ type: "task", task: x })} />
            ))}
          </ul>
        </section>
      ))}

      {b.done.length > 0 && (
        <section className="task-group">
          <div className="done-head">
            <button className="section-label as-btn" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
              Fini <span>{b.done.length}</span>
              <ChevronDown size={16} style={{ transform: showDone ? "rotate(180deg)" : undefined, transition: "transform .2s" }} />
            </button>
            {showDone && (
              <button
                className="link-btn danger"
                onClick={() => {
                  if (confirm(`Efase ${b.done.length} tach ki fini yo?`)) actions.clearDoneTasks();
                }}
              >
                Efase yo
              </button>
            )}
          </div>
          {showDone && (
            <ul className="task-list">
              {b.done.slice(0, 50).map((x, i) => (
                <TaskRow key={x.id} task={x} i={i} onEdit={() => open({ type: "task", task: x })} />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function TaskRow({ task, i, onEdit }: { task: Task; i: number; onEdit: () => void }) {
  const t = today();
  return (
    <li className={`task reveal p-${task.priority} ${task.done ? "is-done" : ""}`} style={{ ["--i" as string]: Math.min(i, 12) }} onClick={onEdit}>
      <CheckCircle checked={task.done} onToggle={() => actions.toggleTask(task.id)} size={28} color={task.priority === 2 ? "var(--c-clay)" : "var(--ink)"} label={`Fini ${task.title}`} />
      <div className="task-main">
        <p className="strike">{task.title}</p>
        {(task.note || task.due || task.priority > 0) && (
          <div className="task-meta">
            {task.priority > 0 && (
              <span className={`prio prio-${task.priority}`}>
                <Flag size={12} /> {task.priority === 2 ? "Ijan" : "Enpòtan"}
              </span>
            )}
            {task.due && !task.done && <span className={`due ${task.due < t ? "late" : task.due === t ? "now" : ""}`}>{relativeDay(task.due)}</span>}
            {task.note && <span className="note">{task.note}</span>}
          </div>
        )}
      </div>
    </li>
  );
}
