import { Plus } from "lucide-react";
import { useState } from "react";
import { useApp } from "../App";
import { COLORS, HABIT_ICONS, HABIT_SUGGESTIONS } from "../lib/catalog";
import { addDays, DAYS_LETTER, DAYS_SHORT, dow, parseKey, relativeDay, today } from "../lib/date";
import { bestStreak, currentStreak, dayProgress, habitDone, isScheduled } from "../lib/stats";
import { actions, useStore } from "../lib/store";
import { CheckCircle, Empty, Ring } from "../components/ui";

export function Habits() {
  const s = useStore();
  const { open } = useApp();
  const t = today();
  const [day, setDay] = useState(t);
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const p = dayProgress(s, day);
  const scheduled = s.habits.filter((h) => isScheduled(h, day) || (day < h.start && h.days.includes(dow(day))));
  const rest = s.habits.filter((h) => !scheduled.includes(h));

  return (
    <div className="screen">
      <header className="page-head reveal" style={{ ["--i" as string]: 0 }}>
        <div>
          <p className="eyebrow">{s.habits.length} abitid</p>
          <h1 className="display">Abitid</h1>
        </div>
        <button className="btn btn-round" onClick={() => open({ type: "habit" })} aria-label="Nouvo abitid">
          <Plus size={22} />
        </button>
      </header>

      {s.habits.length === 0 ? (
        <div className="reveal" style={{ ["--i" as string]: 1 }}>
          <Empty title="Chak gwo chanjman kòmanse ak yon ti pa.">
            <p>Chwazi youn nan lide sa yo, oswa kreye pa w.</p>
          </Empty>
          <div className="suggest">
            {HABIT_SUGGESTIONS.map((x) => {
              const I = HABIT_ICONS[x.icon];
              return (
                <button key={x.name} onClick={() => actions.saveHabit({ ...x })}>
                  <span style={{ color: COLORS[x.color].v }}>
                    <I size={18} />
                  </span>
                  {x.name}
                  <Plus size={16} className="muted" />
                </button>
              );
            })}
          </div>
          <button className="btn btn-primary wide" onClick={() => open({ type: "habit" })}>
            Kreye pwòp abitid mwen
          </button>
        </div>
      ) : (
        <>
          <div className="day-strip reveal" style={{ ["--i" as string]: 1 }}>
            {days.map((d) => {
              const dp = dayProgress(s, d);
              return (
                <button key={d} className={`day-chip ${d === day ? "is-on" : ""} ${d === t ? "is-today" : ""}`} onClick={() => setDay(d)}>
                  <span>{DAYS_SHORT[dow(d)]}</span>
                  <Ring value={dp.ratio} size={34} stroke={3.5} color={d === day ? "var(--paper)" : "var(--c-clay)"} track={d === day ? "rgba(243,238,228,.2)" : "var(--ring-track)"}>
                    <b>{parseKey(d).getDate()}</b>
                  </Ring>
                </button>
              );
            })}
          </div>

          <p className="day-summary reveal" style={{ ["--i" as string]: 2 }}>
            <strong>{relativeDay(day)}</strong> — {p.total === 0 ? "pa gen abitid pwograme." : p.done === p.total ? "tout fini. Bravo!" : `${p.done} sou ${p.total} fini`}
          </p>

          <ul className="habit-list">
            {scheduled.map((h, i) => (
              <HabitCard key={h.id} id={h.id} day={day} i={i + 3} onEdit={() => open({ type: "habit", habit: h })} />
            ))}
          </ul>

          {rest.length > 0 && (
            <>
              <h3 className="section-label">Pa pwograme {relativeDay(day).toLowerCase()}</h3>
              <ul className="habit-list dim">
                {rest.map((h, i) => (
                  <HabitCard key={h.id} id={h.id} day={day} i={i + 3 + scheduled.length} onEdit={() => open({ type: "habit", habit: h })} />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}

function HabitCard({ id, day, i, onEdit }: { id: string; day: string; i: number; onEdit: () => void }) {
  const s = useStore();
  const h = s.habits.find((x) => x.id === id)!;
  const done = habitDone(s, h.id, day);
  const streak = currentStreak(s, h);
  const best = bestStreak(s, h);
  const I = HABIT_ICONS[h.icon] ?? HABIT_ICONS.sprout;
  const color = COLORS[h.color]?.v ?? "var(--c-clay)";
  const t = today();
  const last7 = Array.from({ length: 7 }, (_, k) => addDays(t, k - 6));
  const freq = h.days.length === 7 ? "Chak jou" : [1, 2, 3, 4, 5, 6, 0].filter((d) => h.days.includes(d)).map((d) => DAYS_LETTER[d]).join(" · ");

  return (
    <li className={`habit reveal ${done ? "is-done" : ""}`} style={{ ["--i" as string]: Math.min(i, 12), ["--hc" as string]: color }} onClick={onEdit}>
      <span className="habit-icon">
        <I size={20} />
      </span>
      <div className="habit-main">
        <p className="habit-name strike">{h.name}</p>
        <div className="habit-meta">
          <span className="streak">{streak > 0 ? `${streak} jou youn dèyè lòt` : freq}</span>
          {best > streak && <span className="muted">· rekò {best}</span>}
        </div>
        <div className="dots" aria-hidden>
          {last7.map((d) => (
            <i key={d} className={habitDone(s, h.id, d) ? "on" : isScheduled(h, d) ? "" : "off"} />
          ))}
        </div>
      </div>
      <CheckCircle checked={done} onToggle={() => actions.toggleHabit(h.id, day)} color={color} size={40} label={`Koche ${h.name}`} />
    </li>
  );
}
